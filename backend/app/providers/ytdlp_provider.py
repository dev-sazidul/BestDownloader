from __future__ import annotations

import asyncio
import json
import logging
import os
import re
import shutil
import sys
import tempfile
import time
from collections.abc import AsyncIterator
from dataclasses import dataclass
from typing import Any
from urllib.parse import SplitResult, urlunsplit

import httpx

from app.config import AppConfig
from app.errors import ApiError
from app.providers.base import ProviderLookup, VideoQuality
from app.security.url_safety import is_safe_thumbnail_url

logger = logging.getLogger('YtDlpProvider')

SUPPORTED_HOSTS = [
    'facebook.com',
    'fb.watch',
    'youtube.com',
    'youtu.be',
    'youtube-nocookie.com',
    'tiktok.com',
    'instagram.com',
    'twitter.com',
    'x.com',
    'pinterest.com',
    'pin.it',
]

STANDARD_HEIGHTS = (2160, 1440, 1080, 720, 480, 360, 240, 144)
YOUTUBE_PLAYER_CLIENT_CHAIN: tuple[str, ...] = (
    'android_vr,visionos',
    'tv_downgraded,ios_producer',
    'mweb,web_safari',
    'web_embedded',
)
_YOUTUBE_POT_CLIENTS = frozenset({'mweb,web_safari', 'web_embedded'})
_POT_PING_TIMEOUT_SECONDS = 2.0
_POT_HEALTH_CACHE_TTL_SECONDS = 30.0
_RETRYABLE_YOUTUBE_ERROR_CODES = frozenset({'PROVIDER_BLOCKED', 'PROVIDER_UNAVAILABLE'})
_INSTAGRAM_SHORTCODE = re.compile(r'^[A-Za-z0-9_-]{5,64}$')
_INSTAGRAM_MEDIA_TYPES = frozenset({'reel', 'reels', 'p', 'tv'})
_INSTAGRAM_NON_USERNAME_PREFIXES = frozenset({'share', 'stories', 'explore', 'accounts', 'direct', 'api', 'reel', 'reels', 'p', 'tv'})
_X_STATUS_ID = re.compile(r'^\d{1,20}$')
_X_MAX_STATUS_ID = (1 << 63) - 1
_X_NON_USERNAME_PREFIXES = frozenset({'i', 'home', 'explore', 'search', 'messages', 'notifications', 'settings', 'compose', 'login', 'signup', 'intent', 'hashtag'})
_PINTEREST_PIN_SEGMENT = re.compile(r'^(?:[\w-]+--)?\d{5,25}$')
_IMAGE_EXTENSIONS = frozenset({'jpg', 'jpeg', 'png', 'webp', 'gif', 'heic'})


@dataclass
class YtDlpOpenedDownload:
    stream: AsyncIterator[bytes]
    content_type: str
    content_length: int | None
    filename: str


def _get_ffmpeg_path() -> str | None:
    try:
        import imageio_ffmpeg

        exe = imageio_ffmpeg.get_ffmpeg_exe()
        if exe and os.path.exists(exe):
            return exe
    except Exception:
        pass
    return shutil.which('ffmpeg')


def _get_js_runtimes() -> str | None:
    node = shutil.which('node')
    if node:
        return f'node:{node}'
    return None


def detect_platform_from_hostname(hostname: str) -> str:
    host = hostname.lower().strip('.')
    if host == 'fb.watch' or host == 'facebook.com' or host.endswith('.facebook.com'):
        return 'facebook'
    if host in ('youtu.be', 'youtube.com', 'youtube-nocookie.com') or host.endswith('.youtube.com'):
        return 'youtube'
    if host == 'tiktok.com' or host.endswith('.tiktok.com'):
        return 'tiktok'
    if host == 'instagram.com' or host.endswith('.instagram.com'):
        return 'instagram'
    if host in ('twitter.com', 'x.com') or host.endswith('.twitter.com') or host.endswith('.x.com'):
        return 'x'
    if host == 'reddit.com' or host.endswith('.reddit.com') or host == 'redd.it' or host.endswith('.redd.it'):
        return 'reddit'
    if host == 'pinterest.com' or host.endswith('.pinterest.com') or host == 'pin.it' or host.endswith('.pin.it'):
        return 'pinterest'
    parts = host.split('.')
    if len(parts) >= 2:
        return parts[-2]
    return 'video'


def safe_attachment_filename(platform: str, video_id: str, title: str | None = None, ext: str = 'mp4') -> str:
    clean_ext = re.sub(r'[^A-Za-z0-9]', '', ext) or 'mp4'
    if title:
        cleaned = re.sub(r'[^A-Za-z0-9._-]', '_', title)
        cleaned = re.sub(r'_+', '_', cleaned).strip('._-')
        if cleaned:
            return f'{cleaned[:50]}.{clean_ext}'
    safe_id = re.sub(r'[^A-Za-z0-9._-]', '_', video_id).strip('._-') or 'video'
    return f'{platform}-{safe_id}.{clean_ext}'


def extract_qualities_from_info(info: dict[str, Any]) -> tuple[list[VideoQuality], list[dict[str, Any]]]:
    formats = info.get('formats') or []
    reported_formats: list[dict[str, Any]] = []
    height_sizes: dict[int, int | None] = {}

    for fmt in formats:
        if not isinstance(fmt, dict):
            continue
        vcodec = fmt.get('vcodec')
        if vcodec == 'none':
            continue
        w, h = fmt.get('width'), fmt.get('height')
        if isinstance(w, int) and isinstance(h, int) and w > 0 and h > 0:
            dim = {'width': w, 'height': h}
            if dim not in reported_formats:
                reported_formats.append(dim)
            size = fmt.get('filesize') or fmt.get('filesize_approx')
            size_int = int(size) if isinstance(size, (int, float)) and size > 0 else None
            # Prefer standard bucket or exact height
            bucket = next((std for std in STANDARD_HEIGHTS if abs(h - std) <= 20), h)
            prev = height_sizes.get(bucket)
            if bucket not in height_sizes or (size_int is not None and (prev is None or size_int > prev)):
                height_sizes[bucket] = size_int

    qualities: list[VideoQuality] = []
    for height in sorted(height_sizes.keys(), reverse=True):
        label = f'{height}p HD' if height >= 720 else f'{height}p'
        qualities.append(
            VideoQuality(
                id=f'{height}p',
                label=label,
                available=True,
                file_size_bytes=height_sizes[height],
                format='mp4',
            )
        )

    if not qualities:
        ext = info.get('ext') or 'mp4'
        filesize = info.get('filesize') or info.get('filesize_approx')
        filesize_val = int(filesize) if isinstance(filesize, (int, float)) and filesize > 0 else None
        qualities.append(
            VideoQuality(
                id='source',
                label='Original / Best available',
                available=True,
                file_size_bytes=filesize_val,
                format=ext,
            )
        )

    return qualities, reported_formats


def build_format_selector(quality_id: str) -> str:
    match = re.fullmatch(r'(\d{3,4})p', quality_id)
    if match:
        h = int(match.group(1))
        return (
            f'bestvideo[height<={h}][ext=mp4]+bestaudio[ext=m4a]/'
            f'bestvideo[height<={h}]+bestaudio/'
            f'best[height<={h}][ext=mp4]/best[height<={h}]/best'
        )
    return 'bestvideo[ext=mp4]+bestaudio[ext=m4a]/best[ext=mp4]/best'


def validate_instagram_url(page_url: SplitResult) -> None:
    """Validate that an Instagram URL targets a supported public video path (/reel/, /reels/, /p/, /tv/)."""
    segments = [seg for seg in (page_url.path or '').split('/') if seg]
    if not segments:
        raise ApiError(
            400,
            'INVALID_URL',
            'Please enter a direct public Instagram Reel (/reel/, /reels/), video post (/p/), or video (/tv/) link.',
        )

    first = segments[0].lower()
    if first == 'stories':
        raise ApiError(
            403,
            'LOGIN_REQUIRED',
            'Instagram Stories require login and are not supported. ReelFetch only downloads public Instagram Reels and video posts.',
        )
    if first == 'reels' and len(segments) >= 2 and segments[1].lower() == 'audio':
        raise ApiError(
            422,
            'UNSUPPORTED_LINK',
            'Instagram audio-only pages are not supported. Paste a public Reel or video post link instead.',
        )
    if first == 'share':
        raise ApiError(
            422,
            'UNSUPPORTED_LINK',
            'Instagram share redirect links are not supported directly. Open the link in your browser and copy the full instagram.com/reel/ or instagram.com/p/ URL.',
        )

    if first in _INSTAGRAM_MEDIA_TYPES:
        if len(segments) >= 2 and _INSTAGRAM_SHORTCODE.fullmatch(segments[1]):
            return
        raise ApiError(
            400,
            'INVALID_URL',
            'That Instagram link is missing a valid post or Reel ID. Paste the full public /reel/, /reels/, /p/, or /tv/ URL.',
        )

    if (
        len(segments) >= 3
        and first not in _INSTAGRAM_NON_USERNAME_PREFIXES
        and segments[1].lower() in _INSTAGRAM_MEDIA_TYPES
        and _INSTAGRAM_SHORTCODE.fullmatch(segments[2])
    ):
        return

    raise ApiError(
        400,
        'INVALID_URL',
        'Please enter a direct public Instagram Reel (/reel/, /reels/), video post (/p/), or video (/tv/) link.',
    )


def validate_x_url(page_url: SplitResult) -> None:
    """Validate that an X (Twitter) URL targets a public post status (/status/<id> or /statuses/<id>)."""
    segments = [seg for seg in (page_url.path or '').split('/') if seg]
    if not segments:
        raise ApiError(
            400,
            'INVALID_URL',
            'Please enter a direct public X (Twitter) post link (for example, https://x.com/user/status/1234567890).',
        )

    first = segments[0].lower()
    if first == 'i' and len(segments) >= 2 and segments[1].lower() in ('spaces', 'broadcasts'):
        raise ApiError(
            422,
            'UNSUPPORTED_LINK',
            'X Spaces and live broadcasts are not supported. Paste a public X (Twitter) video post status link instead.',
        )

    status_id: str | None = None
    if first == 'i' and len(segments) >= 4 and segments[1].lower() == 'web' and segments[2].lower() in ('status', 'statuses'):
        status_id = segments[3]
    elif first == 'i' and len(segments) >= 3 and segments[1].lower() in ('status', 'statuses'):
        status_id = segments[2]
    elif first in ('status', 'statuses') and len(segments) >= 2:
        status_id = segments[1]
    elif len(segments) >= 3 and first not in _X_NON_USERNAME_PREFIXES and segments[1].lower() in ('status', 'statuses'):
        status_id = segments[2]

    if status_id and _X_STATUS_ID.fullmatch(status_id) and int(status_id) <= _X_MAX_STATUS_ID:
        return

    raise ApiError(
        400,
        'INVALID_URL',
        'Please enter a direct public X (Twitter) post link (for example, https://x.com/user/status/1234567890).',
    )


def validate_pinterest_url(page_url: SplitResult) -> None:
    """Validate that a Pinterest URL targets a direct public pin (/pin/<id> or /pin/<slug>--<id>)."""
    host = (page_url.hostname or '').lower().strip('.')
    if host == 'pin.it' or host.endswith('.pin.it'):
        raise ApiError(
            422,
            'UNSUPPORTED_LINK',
            'Short pin.it links are not supported directly. Open the link in your browser and paste the full pinterest.com/pin/... URL.',
        )

    segments = [seg for seg in (page_url.path or '').split('/') if seg]
    if len(segments) >= 2 and segments[0].lower() == 'pin' and _PINTEREST_PIN_SEGMENT.fullmatch(segments[1]):
        return

    raise ApiError(
        400,
        'INVALID_URL',
        'Please enter a direct public Pinterest video pin link (for example, https://www.pinterest.com/pin/1234567890/).',
    )


def _select_video_entry(info: dict[str, Any]) -> dict[str, Any]:
    """For carousel/playlist responses (e.g. multi-item Instagram /p/ posts), pick the first video entry."""
    if info.get('_type') != 'playlist' or not isinstance(info.get('entries'), list):
        return info

    entries = [entry for entry in info['entries'] if isinstance(entry, dict)]
    for entry in entries:
        formats = entry.get('formats') or []
        has_video_format = any(
            isinstance(fmt, dict)
            and fmt.get('vcodec') != 'none'
            and str(fmt.get('ext') or '').lower() not in _IMAGE_EXTENSIONS
            for fmt in formats
        )
        entry_ext = str(entry.get('ext') or '').lower()
        if has_video_format or (entry_ext in ('mp4', 'webm', 'mov', 'm4v') and entry.get('vcodec') != 'none'):
            merged = dict(entry)
            for key in ('id', 'title', 'description', 'thumbnail'):
                if not merged.get(key) and info.get(key):
                    merged[key] = info[key]
            return merged

    raise ApiError(
        422,
        'VIDEO_NOT_AVAILABLE',
        'This post does not contain a downloadable video (photo-only posts are not supported).',
    )


def map_ytdlp_error(stderr_text: str, platform: str = 'video') -> ApiError:
    msg = stderr_text.lower()
    platform_labels = {
        'youtube': 'YouTube',
        'x': 'X (Twitter)',
        'tiktok': 'TikTok',
        'facebook': 'Facebook',
        'instagram': 'Instagram',
        'pinterest': 'Pinterest',
    }
    platform_label = platform_labels.get(
        platform,
        platform.capitalize() if platform and platform != 'video' else 'The source platform',
    )
    sanitized_log = ' '.join(stderr_text.strip().splitlines())[:400]
    if sanitized_log:
        logger.warning('yt-dlp failed platform=%s detail=%s', platform, sanitized_log)

    if 'larger than' in msg or 'max-filesize' in msg or 'max_filesize' in msg:
        return ApiError(413, 'FILE_TOO_LARGE', 'The video file exceeds the configured size limit.')
    if 'not a bot' in msg or 'confirm you’re not a bot' in msg or "confirm you're not a bot" in msg or 'could not retrieve guest token' in msg:
        return ApiError(503, 'PROVIDER_BLOCKED', f'{platform_label} is temporarily blocking this request, please try again shortly.')
    if '429' in msg or 'too many requests' in msg or 'rate limit' in msg or 'rate-limit' in msg or 'please wait a few minutes' in msg:
        return ApiError(503, 'PROVIDER_UNAVAILABLE', f'{platform_label} is temporarily limiting requests. Please try again shortly.')
    if 'there is no video in this post' in msg:
        return ApiError(422, 'VIDEO_NOT_AVAILABLE', 'This Instagram post does not contain a downloadable video (photo-only posts are not supported).')
    if platform == 'pinterest' and ('no video formats' in msg or 'no video' in msg):
        return ApiError(
            422,
            'VIDEO_NOT_AVAILABLE',
            'This Pinterest pin does not contain a downloadable video (image-only pins are not supported).',
        )
    if 'no video could be found in this tweet' in msg or 'is not a video' in msg:
        return ApiError(
            422,
            'VIDEO_NOT_AVAILABLE',
            'No downloadable video was found in this X (Twitter) post (text-only, image-only, or restricted posts are not supported).',
        )
    if 'unsupported url' in msg:
        return ApiError(422, 'UNSUPPORTED_LINK', 'This link format is not supported for video downloads.')
    if platform == 'instagram' and 'empty media response' in msg:
        return ApiError(
            403,
            'LOGIN_REQUIRED',
            'This Instagram post is private, requires login, has been removed, or Instagram is temporarily restricting access. Confirm it is public without signing in.',
        )
    if (
        'protected tweet' in msg
        or 'not authorized to view' in msg
        or 'nsfw tweet requires authentication' in msg
        or 'http error 401' in msg
        or 'unauthorized' in msg
        or 'this content is unreachable' in msg
        or 'you need to log in' in msg
        or 'login' in msg
        or 'cookies' in msg
        or 'authentication' in msg
        or 'private' in msg
        or 'confirm your age' in msg
        or 'age-restricted' in msg
        or 'age gate' in msg
        or 'members-only' in msg
        or 'join this channel' in msg
    ):
        return ApiError(403, 'LOGIN_REQUIRED', 'This video requires login or is private/restricted on the source platform.')
    if 'restricted' in msg or 'permission' in msg:
        return ApiError(403, 'VIDEO_NOT_PERMITTED', 'This video is restricted and cannot be accessed.')
    if (
        'tweet has been deleted' in msg
        or 'tweet is unavailable' in msg
        or 'requested tweet is unavailable' in msg
        or 'syndication endpoint returned empty json' in msg
        or 'unavailable' in msg
        or 'not found' in msg
        or '404' in msg
        or 'does not exist' in msg
        or 'has been removed' in msg
        or 'no video' in msg
        or 'no video formats' in msg
        or 'incomplete youtube id' in msg
    ):
        return ApiError(404, 'VIDEO_NOT_FOUND', 'This video was not found, has been removed, or contains no downloadable video.')
    return ApiError(422, 'VIDEO_NOT_AVAILABLE', 'The video details could not be retrieved from this link.')


def cleanup_stale_temp_files(temp_dir: str | None = None) -> int:
    target = temp_dir or tempfile.gettempdir()
    removed = 0
    try:
        for item in os.listdir(target):
            if item.startswith('rf_'):
                path = os.path.join(target, item)
                if os.path.isfile(path):
                    try:
                        os.remove(path)
                        removed += 1
                    except OSError:
                        pass
    except OSError:
        pass
    return removed


class YtDlpVideoProvider:
    platform = 'ytdlp'
    universal = False
    hosts = SUPPORTED_HOSTS
    unavailable_message = 'yt-dlp video downloader is not available.'

    def __init__(self, config: AppConfig, retry_backoff_seconds: float = 1.5):
        self._config = config
        self._download_semaphore = asyncio.Semaphore(max(1, config.max_concurrent_downloads))
        self._retry_backoff_seconds = max(0.0, retry_backoff_seconds)
        self._pot_health_checked_at: float = 0.0
        self._pot_health_ok: bool = False

    def is_configured(self) -> bool:
        return True

    async def _is_pot_provider_reachable(self) -> bool:
        base_url = self._config.ytdlp_pot_provider_base_url.rstrip('/')
        if not base_url:
            return False
        now = time.monotonic()
        if self._pot_health_checked_at and (now - self._pot_health_checked_at) < _POT_HEALTH_CACHE_TTL_SECONDS:
            return self._pot_health_ok
        ok = False
        try:
            async with httpx.AsyncClient(timeout=_POT_PING_TIMEOUT_SECONDS) as client:
                resp = await client.get(f'{base_url}/ping')
                ok = resp.status_code == 200
        except Exception as exc:
            logger.warning('bgutil pot-provider unreachable at %s/ping (%s); falling back without PO token', base_url, type(exc).__name__)
        self._pot_health_checked_at = now
        self._pot_health_ok = ok
        return ok

    def _base_args(
        self,
        platform: str = 'video',
        extra_extractor_args: str | None = None,
        pot_base_url: str | None = None,
    ) -> list[str]:
        args = [
            sys.executable,
            '-m',
            'yt_dlp',
            '--quiet',
            '--no-warnings',
            '--no-playlist',
        ]
        ffmpeg_exe = _get_ffmpeg_path()
        if ffmpeg_exe:
            args.extend(['--ffmpeg-location', ffmpeg_exe])
        js_runtime = _get_js_runtimes()
        if js_runtime:
            args.extend(['--js-runtimes', js_runtime])
        cookies_file = self._config.ytdlp_cookies_file
        if cookies_file and os.path.isfile(cookies_file):
            args.extend(['--cookies', cookies_file])
        if platform == 'youtube':
            yt_parts: list[str] = []
            player_client = extra_extractor_args or self._config.ytdlp_youtube_player_client
            if player_client:
                yt_parts.append(f'player_client={player_client}')
            if self._config.ytdlp_youtube_po_token:
                yt_parts.append(f'po_token={self._config.ytdlp_youtube_po_token}')
            if yt_parts:
                args.extend(['--extractor-args', f"youtube:{';'.join(yt_parts)}"])
            if pot_base_url:
                args.extend(['--extractor-args', f'youtubepot-bgutilhttp:base_url={pot_base_url}'])
        return args

    async def _run_subprocess(self, args: list[str], timeout_seconds: float, platform: str = 'video') -> tuple[bytes, bytes]:
        proc = await asyncio.create_subprocess_exec(
            *args,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        try:
            async with asyncio.timeout(timeout_seconds):
                stdout, stderr = await proc.communicate()
        except TimeoutError:
            try:
                proc.kill()
            except ProcessLookupError:
                pass
            await proc.wait()
            raise
        if proc.returncode != 0:
            raise map_ytdlp_error(stderr.decode('utf-8', errors='replace'), platform=platform)
        return stdout, stderr

    def _youtube_client_plan(self) -> list[str | None]:
        if self._config.ytdlp_youtube_player_client:
            return [self._config.ytdlp_youtube_player_client]
        return list(YOUTUBE_PLAYER_CLIENT_CHAIN)

    async def _run_with_platform_fallback(
        self,
        platform: str,
        tail_args: list[str],
        timeout_seconds: float,
    ) -> tuple[bytes, bytes]:
        if platform != 'youtube':
            args = [*self._base_args(platform=platform), *tail_args]
            return await self._run_subprocess(args, timeout_seconds, platform=platform)

        clients = self._youtube_client_plan()
        pot_base_url: str | None = None
        pot_checked = False
        last_error: ApiError | None = None

        for client in clients:
            use_pot_url: str | None = None
            needs_pot = (client in _YOUTUBE_POT_CLIENTS) or bool(self._config.ytdlp_youtube_player_client)
            if needs_pot and self._config.ytdlp_pot_provider_base_url:
                if not pot_checked:
                    pot_checked = True
                    if await self._is_pot_provider_reachable():
                        pot_base_url = self._config.ytdlp_pot_provider_base_url.rstrip('/')
                use_pot_url = pot_base_url

            args = [
                *self._base_args(platform='youtube', extra_extractor_args=client, pot_base_url=use_pot_url),
                *tail_args,
            ]
            try:
                return await self._run_subprocess(args, timeout_seconds, platform='youtube')
            except ApiError as err:
                if err.code not in _RETRYABLE_YOUTUBE_ERROR_CODES:
                    raise
                last_error = err
                logger.warning('youtube player_client=%s blocked/limited code=%s; trying next fallback', client or 'default', err.code)

        # One final retry with backoff after cycling through the fallback chain.
        if last_error is not None:
            if self._retry_backoff_seconds > 0:
                await asyncio.sleep(self._retry_backoff_seconds)
            retry_client = 'mweb,web_safari' if (pot_base_url and 'mweb,web_safari' in clients) else clients[0]
            retry_pot_url = pot_base_url if retry_client in _YOUTUBE_POT_CLIENTS else None
            retry_args = [
                *self._base_args(platform='youtube', extra_extractor_args=retry_client, pot_base_url=retry_pot_url),
                *tail_args,
            ]
            logger.info('youtube final backoff retry player_client=%s after %.1fs', retry_client or 'default', self._retry_backoff_seconds)
            return await self._run_subprocess(retry_args, timeout_seconds, platform='youtube')

        raise ApiError(503, 'PROVIDER_BLOCKED', 'YouTube is temporarily blocking this request, please try again shortly.')

    async def lookup(self, page_url: SplitResult) -> ProviderLookup:
        url_str = urlunsplit(page_url)
        platform = detect_platform_from_hostname(page_url.hostname or '')
        if platform == 'instagram':
            validate_instagram_url(page_url)
        elif platform == 'x':
            validate_x_url(page_url)
        elif platform == 'pinterest':
            validate_pinterest_url(page_url)

        try:
            stdout, _ = await self._run_with_platform_fallback(
                platform=platform,
                tail_args=['--dump-single-json', url_str],
                timeout_seconds=self._config.request_timeout_ms / 1000,
            )
            info = json.loads(stdout.decode('utf-8', errors='replace'))
        except TimeoutError:
            raise ApiError(504, 'PROVIDER_TIMEOUT', 'The video provider timed out.') from None
        except ApiError:
            raise
        except Exception as exc:
            logger.warning('yt-dlp lookup failed type=%s', type(exc).__name__)
            raise ApiError(503, 'PROVIDER_ERROR', 'The video provider returned an unexpected error.') from None

        if not isinstance(info, dict):
            raise ApiError(422, 'VIDEO_NOT_AVAILABLE', 'The video details could not be retrieved from this link.')

        info = _select_video_entry(info)
        if not info.get('formats') and str(info.get('ext') or '').lower() in _IMAGE_EXTENSIONS:
            raise ApiError(422, 'VIDEO_NOT_AVAILABLE', 'This post does not contain a downloadable video (photo-only posts are not supported).')

        video_id = str(info.get('id') or 'video')
        raw_title = ' '.join(str(info.get('title') or '').split())
        title = raw_title[:180] or None
        raw_description = str(info.get('description') or '').strip()
        description = raw_description[:500] or None
        raw_thumb = info.get('thumbnail')
        thumbnail_url = raw_thumb if is_safe_thumbnail_url(raw_thumb) else None
        duration_seconds = info.get('duration')
        duration_val = float(duration_seconds) if isinstance(duration_seconds, (int, float)) and duration_seconds > 0 else None

        qualities, reported_formats = extract_qualities_from_info(info)

        return ProviderLookup(
            platform=platform,
            video_id=video_id,
            source_label=f'yt-dlp ({platform.capitalize()})',
            qualities=qualities,
            reported_formats=reported_formats,
            title=title,
            description=description,
            thumbnail_url=thumbnail_url,
            webpage_url=url_str,
            duration_seconds=duration_val,
        )

    async def download_video(
        self,
        url: str,
        job_id: str,
        quality_id: str,
        timeout_ms: int,
        max_bytes: int,
        platform: str = 'video',
        video_id: str = 'video',
        title: str | None = None,
    ) -> YtDlpOpenedDownload:
        temp_dir = tempfile.gettempdir()
        out_template = os.path.join(temp_dir, f'rf_{job_id}_%(id)s.%(ext)s')
        format_spec = build_format_selector(quality_id)
        tail_args = [
            '--format',
            format_spec,
            '--merge-output-format',
            'mp4',
            '--max-filesize',
            str(max_bytes),
            '--output',
            out_template,
            url,
        ]

        async with self._download_semaphore:
            try:
                await self._run_with_platform_fallback(
                    platform=platform,
                    tail_args=tail_args,
                    timeout_seconds=timeout_ms / 1000,
                )
            except TimeoutError:
                self._cleanup_pattern(temp_dir, job_id)
                raise ApiError(504, 'PROVIDER_TIMEOUT', 'The video file host did not respond before the timeout.') from None
            except ApiError:
                self._cleanup_pattern(temp_dir, job_id)
                raise
            except Exception as exc:
                self._cleanup_pattern(temp_dir, job_id)
                logger.warning('yt-dlp download failed type=%s', type(exc).__name__)
                raise ApiError(503, 'VIDEO_NOT_AVAILABLE', 'The video file could not be transferred.') from None

            actual_path = self._find_downloaded_file('', temp_dir, job_id)
            if not actual_path or not os.path.isfile(actual_path):
                self._cleanup_pattern(temp_dir, job_id)
                raise ApiError(422, 'VIDEO_NOT_AVAILABLE', 'The video file could not be found after download.')

            file_size = os.path.getsize(actual_path)
            if file_size > max_bytes:
                self._cleanup_file(actual_path)
                raise ApiError(413, 'FILE_TOO_LARGE', 'The video file exceeds the configured size limit.')

            _root, ext = os.path.splitext(actual_path)
            clean_ext = ext.lstrip('.').lower() or 'mp4'
            content_type = 'video/mp4' if clean_ext == 'mp4' else f'video/{clean_ext}'
            filename = safe_attachment_filename(platform, video_id, title, clean_ext)

            return YtDlpOpenedDownload(
                stream=self._stream_and_cleanup(actual_path),
                content_type=content_type,
                content_length=file_size,
                filename=filename,
            )

    def _find_downloaded_file(self, prepared: str, temp_dir: str, job_id: str) -> str | None:
        if prepared and os.path.isfile(prepared):
            return prepared
        prefix = f'rf_{job_id}_'
        try:
            for item in os.listdir(temp_dir):
                if item.startswith(prefix) and not item.endswith('.part') and not item.endswith('.ytdl'):
                    candidate = os.path.join(temp_dir, item)
                    if os.path.isfile(candidate):
                        return candidate
        except OSError:
            pass
        return None

    def _cleanup_pattern(self, temp_dir: str, job_id: str) -> None:
        prefix = f'rf_{job_id}_'
        try:
            for item in os.listdir(temp_dir):
                if item.startswith(prefix):
                    self._cleanup_file(os.path.join(temp_dir, item))
        except OSError:
            pass

    @staticmethod
    def _cleanup_file(path: str) -> None:
        try:
            if os.path.exists(path):
                os.remove(path)
        except OSError:
            pass

    async def _stream_and_cleanup(self, filepath: str, chunk_size: int = 64 * 1024) -> AsyncIterator[bytes]:
        try:
            with open(filepath, 'rb') as f:
                while True:
                    chunk = await asyncio.to_thread(f.read, chunk_size)
                    if not chunk:
                        break
                    yield chunk
        finally:
            self._cleanup_file(filepath)
