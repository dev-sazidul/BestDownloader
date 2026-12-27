from __future__ import annotations

import asyncio
import json
import os
import tempfile
from unittest.mock import AsyncMock, MagicMock, patch
from urllib.parse import urlsplit

import pytest

from app.errors import ApiError
from app.providers.ytdlp_provider import (
    YtDlpVideoProvider,
    build_format_selector,
    detect_platform_from_hostname,
    extract_qualities_from_info,
    map_ytdlp_error,
    safe_attachment_filename,
    validate_instagram_url,
    validate_pinterest_url,
    validate_x_url,
)
from app.videos.service import VideosService
from tests.helpers import config, run


def test_detect_platform_from_hostname():
    assert detect_platform_from_hostname('www.facebook.com') == 'facebook'
    assert detect_platform_from_hostname('fb.watch') == 'facebook'
    assert detect_platform_from_hostname('m.facebook.com') == 'facebook'
    assert detect_platform_from_hostname('youtube.com') == 'youtube'
    assert detect_platform_from_hostname('youtu.be') == 'youtube'
    assert detect_platform_from_hostname('www.tiktok.com') == 'tiktok'
    assert detect_platform_from_hostname('instagram.com') == 'instagram'
    assert detect_platform_from_hostname('x.com') == 'x'
    assert detect_platform_from_hostname('twitter.com') == 'x'
    assert detect_platform_from_hostname('reddit.com') == 'reddit'
    assert detect_platform_from_hostname('redd.it') == 'reddit'
    assert detect_platform_from_hostname('pinterest.com') == 'pinterest'
    assert detect_platform_from_hostname('pin.it') == 'pinterest'
    assert detect_platform_from_hostname('vimeo.com') == 'vimeo'
    assert detect_platform_from_hostname('singleword') == 'video'


def test_safe_attachment_filename():
    assert safe_attachment_filename('facebook', '123', 'My Cool Video! @2026', 'mp4') == 'My_Cool_Video_2026.mp4'
    assert safe_attachment_filename('youtube', 'abc_123', None, 'mp4') == 'youtube-abc_123.mp4'
    assert safe_attachment_filename('tiktok', '789', '   ', 'webm') == 'tiktok-789.webm'


def test_extract_qualities_discovers_unique_heights_and_falls_back_to_source():
    info = {
        'id': 'vid1',
        'ext': 'mp4',
        'formats': [
            {'vcodec': 'none', 'acodec': 'mp4a'},
            {'width': 1920, 'height': 1080, 'vcodec': 'avc1', 'filesize': 12_000_000},
            {'width': 1920, 'height': 1080, 'vcodec': 'vp9', 'filesize': 9_000_000},
            {'width': 1280, 'height': 720, 'vcodec': 'avc1', 'filesize': 6_000_000},
            {'width': 640, 'height': 360, 'vcodec': 'avc1', 'filesize': 2_500_000},
        ],
    }
    qualities, reported = extract_qualities_from_info(info)
    assert [q.id for q in qualities] == ['1080p', '720p', '360p']
    assert [q.label for q in qualities] == ['1080p HD', '720p HD', '360p']
    assert qualities[0].file_size_bytes == 12_000_000
    assert reported == [
        {'width': 1920, 'height': 1080},
        {'width': 1280, 'height': 720},
        {'width': 640, 'height': 360},
    ]

    fallback_q, _ = extract_qualities_from_info({'id': 'fb1', 'ext': 'mp4', 'formats': []})
    assert len(fallback_q) == 1
    assert fallback_q[0].id == 'source'


def test_build_format_selector_and_error_mapping():
    assert 'height<=720' in build_format_selector('720p')
    assert 'bestvideo[ext=mp4]' in build_format_selector('source')

    bot_err = map_ytdlp_error("ERROR: [youtube] jNQXAC9IVRw: Sign in to confirm you're not a bot. Use --cookies for the authentication.", platform='youtube')
    assert bot_err.status_code == 503
    assert bot_err.code == 'PROVIDER_BLOCKED'
    assert 'YouTube is temporarily blocking' in bot_err.message

    private_err = map_ytdlp_error('ERROR: [youtube] abc: Private video. Sign in if you have been granted access', platform='youtube')
    assert private_err.status_code == 403
    assert private_err.code == 'LOGIN_REQUIRED'

    age_err = map_ytdlp_error('ERROR: [youtube] abc: Sign in to confirm your age. This video may be inappropriate for some users.', platform='youtube')
    assert age_err.status_code == 403
    assert age_err.code == 'LOGIN_REQUIRED'

    assert map_ytdlp_error('This video is unavailable', platform='youtube').status_code == 404
    assert map_ytdlp_error('HTTP Error 429: Too Many Requests', platform='youtube').status_code == 503
    assert map_ytdlp_error('Some generic extraction error', platform='youtube').status_code == 422


def test_ytdlp_lookup_parses_metadata():
    app_cfg = config(enable_yt_dlp=True)
    provider = YtDlpVideoProvider(app_cfg)

    fake_info = {
        'id': 'test12345',
        'title': 'Test Video Title',
        'description': 'A description of the test video',
        'thumbnail': 'https://example.com/thumb.jpg',
        'duration': 120.5,
        'ext': 'mp4',
        'filesize': 5_000_000,
        'formats': [
            {'width': 1920, 'height': 1080, 'vcodec': 'avc1', 'filesize': 5_000_000},
            {'width': 1280, 'height': 720, 'vcodec': 'avc1', 'filesize': 2_500_000},
            {'width': 1920, 'height': 1080, 'vcodec': 'vp9', 'filesize': 4_000_000},
        ],
    }

    with patch.object(provider, '_run_subprocess', new=AsyncMock(return_value=(json.dumps(fake_info).encode(), b''))):
        lookup = run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=test12345')))

    assert lookup.platform == 'youtube'
    assert lookup.video_id == 'test12345'
    assert lookup.title == 'Test Video Title'
    assert lookup.thumbnail_url == 'https://example.com/thumb.jpg'
    assert lookup.duration_seconds == 120.5
    assert [q.id for q in lookup.qualities] == ['1080p', '720p']
    assert lookup.reported_formats == [{'width': 1920, 'height': 1080}, {'width': 1280, 'height': 720}]


def test_ytdlp_lookup_rejects_unsafe_thumbnail_and_kills_on_timeout():
    app_cfg = config(enable_yt_dlp=True, request_timeout_ms=50)
    provider = YtDlpVideoProvider(app_cfg)

    fake_info = {'id': 't1', 'thumbnail': 'http://127.0.0.1/evil.jpg', 'formats': []}
    with patch.object(provider, '_run_subprocess', new=AsyncMock(return_value=(json.dumps(fake_info).encode(), b''))):
        lookup = run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=t1')))
    assert lookup.thumbnail_url is None

    proc = MagicMock()
    proc.kill = MagicMock()
    proc.wait = AsyncMock(return_value=-9)

    async def slow_comm():
        await asyncio.sleep(1.0)
        return b'', b''

    proc.communicate = slow_comm

    with patch('asyncio.create_subprocess_exec', new=AsyncMock(return_value=proc)):
        with pytest.raises(ApiError) as exc_info:
            run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=slow')))
        assert exc_info.value.code == 'PROVIDER_TIMEOUT'
        assert exc_info.value.status_code == 504
        proc.kill.assert_called_once()


def test_ytdlp_download_and_stream_cleanup():
    app_cfg = config(enable_yt_dlp=True, max_download_bytes=10_000_000)
    provider = YtDlpVideoProvider(app_cfg)

    temp_dir = tempfile.gettempdir()
    sample_file = os.path.join(temp_dir, 'rf_testjob_sample.mp4')
    with open(sample_file, 'wb') as f:
        f.write(b'sample-video-bytes-for-download')

    try:
        with patch.object(provider, '_run_subprocess', new=AsyncMock(return_value=(b'', b''))):
            opened = run(
                provider.download_video(
                    url='https://www.youtube.com/watch?v=sample',
                    job_id='testjob',
                    quality_id='720p',
                    timeout_ms=5000,
                    max_bytes=10_000_000,
                    platform='youtube',
                    video_id='sample',
                    title='Sample Video',
                )
            )

        assert opened.content_type == 'video/mp4'
        assert opened.content_length == len(b'sample-video-bytes-for-download')
        assert opened.filename == 'Sample_Video.mp4'

        async def read_stream():
            return b''.join([chunk async for chunk in opened.stream])

        assert run(read_stream()) == b'sample-video-bytes-for-download'
        assert not os.path.exists(sample_file)
    finally:
        if os.path.exists(sample_file):
            os.remove(sample_file)


def test_ytdlp_base_args_includes_cookies_only_when_file_exists(tmp_path):
    missing_cfg = config(enable_yt_dlp=True, ytdlp_cookies_file=str(tmp_path / 'missing.txt'))
    assert '--cookies' not in YtDlpVideoProvider(missing_cfg)._base_args()

    cookie_file = tmp_path / 'cookies.txt'
    cookie_file.write_text('# Netscape HTTP Cookie File\n', encoding='utf-8')
    valid_cfg = config(enable_yt_dlp=True, ytdlp_cookies_file=str(cookie_file))
    args = YtDlpVideoProvider(valid_cfg)._base_args()
    idx = args.index('--cookies')
    assert args[idx + 1] == str(cookie_file)


def test_ytdlp_youtube_bot_block_retries_with_fallback_client():
    app_cfg = config(enable_yt_dlp=True)
    provider = YtDlpVideoProvider(app_cfg)
    fake_info = {'id': 'jNQXAC9IVRw', 'title': 'Me at the zoo', 'formats': []}
    calls = []

    async def fake_sub(args, timeout_seconds, platform='video'):
        calls.append(args)
        if len(calls) == 1:
            raise ApiError(503, 'PROVIDER_BLOCKED', 'YouTube is temporarily blocking this request, please try again shortly.')
        return json.dumps(fake_info).encode(), b''

    with patch.object(provider, '_run_subprocess', side_effect=fake_sub):
        lookup = run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=jNQXAC9IVRw')))

    assert lookup.title == 'Me at the zoo'
    assert len(calls) == 2
    assert 'youtube:player_client=android_vr,visionos' in calls[0]
    assert 'youtube:player_client=tv_downgraded,ios_producer' in calls[1]


def test_videos_service_full_ytdlp_flow():
    from app.providers.facebook.provider import FacebookVideoProvider

    app_cfg = config(enable_yt_dlp=True)
    fb = FacebookVideoProvider(app_cfg)
    service = VideosService(app_cfg, fb)

    fake_info = {'id': 'ytvideo123', 'title': 'Test YT Stream', 'ext': 'mp4', 'duration': 60, 'formats': []}
    temp_dir = tempfile.gettempdir()
    sample_file = os.path.join(temp_dir, 'rf_placeholder.mp4')

    try:
        with patch.object(service._ytdlp_provider, '_run_subprocess', new=AsyncMock(return_value=(json.dumps(fake_info).encode(), b''))):
            lookup_res = run(service.lookup('https://www.youtube.com/watch?v=ytvideo123'))

        assert lookup_res['platform'] == 'youtube'
        lookup_id = lookup_res['lookupId']
        download_res = run(service.create_download(lookup_id, 'source'))
        job_id = download_res['jobId']

        sample_file = os.path.join(temp_dir, f'rf_{job_id}_ytvideo123.mp4')
        with open(sample_file, 'wb') as f:
            f.write(b'downloaded-bytes-123')

        with patch.object(service._ytdlp_provider, '_run_subprocess', new=AsyncMock(return_value=(b'', b''))):
            opened = run(service.open_download(job_id))

        assert opened.filename == 'Test_YT_Stream.mp4'

        async def consume():
            return b''.join([chunk async for chunk in opened.stream])

        assert run(consume()) == b'downloaded-bytes-123'
        assert not os.path.exists(sample_file)
        assert service.get_download(job_id)['status'] == 'completed'
    finally:
        if os.path.exists(sample_file):
            os.remove(sample_file)


def test_ytdlp_base_args_includes_cookies_only_when_file_exists(tmp_path):
    missing_cfg = config(enable_yt_dlp=True, ytdlp_cookies_file=str(tmp_path / 'missing.txt'))
    assert '--cookies' not in YtDlpVideoProvider(missing_cfg)._base_args()

    cookie_file = tmp_path / 'cookies.txt'
    cookie_file.write_text('# Netscape HTTP Cookie File\n', encoding='utf-8')
    valid_cfg = config(enable_yt_dlp=True, ytdlp_cookies_file=str(cookie_file))
    args = YtDlpVideoProvider(valid_cfg)._base_args()
    idx = args.index('--cookies')
    assert args[idx + 1] == str(cookie_file)


def test_ytdlp_youtube_bot_block_retries_with_fallback_client():
    app_cfg = config(enable_yt_dlp=True)
    provider = YtDlpVideoProvider(app_cfg)
    fake_info = {'id': 'jNQXAC9IVRw', 'title': 'Me at the zoo', 'formats': []}
    calls = []

    async def fake_sub(args, timeout_seconds, platform='video'):
        calls.append(args)
        if len(calls) == 1:
            raise ApiError(503, 'PROVIDER_BLOCKED', 'YouTube is temporarily blocking this request, please try again shortly.')
        return json.dumps(fake_info).encode(), b''

    with patch.object(provider, '_run_subprocess', side_effect=fake_sub):
        lookup = run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=jNQXAC9IVRw')))

    assert lookup.title == 'Me at the zoo'
    assert len(calls) == 2
    assert 'youtube:player_client=android_vr,visionos' in calls[0]
    assert 'youtube:player_client=tv_downgraded,ios_producer' in calls[1]



def test_validate_instagram_url_accepts_public_video_paths_and_rejects_invalid():
    for valid in (
        'https://www.instagram.com/reel/Chunk8-jurw/',
        'https://www.instagram.com/reels/Cop84x6u7CP/',
        'https://instagram.com/p/aye83DjauH/?utm_source=ig_web',
        'https://www.instagram.com/tv/aye83DjauH/',
        'https://www.instagram.com/some_creator/reel/CWqAgUZgCku/',
    ):
        validate_instagram_url(urlsplit(valid))

    with pytest.raises(ApiError) as stories_exc:
        validate_instagram_url(urlsplit('https://www.instagram.com/stories/instagram/1234567890/'))
    assert stories_exc.value.status_code == 403
    assert stories_exc.value.code == 'LOGIN_REQUIRED'

    with pytest.raises(ApiError) as audio_exc:
        validate_instagram_url(urlsplit('https://www.instagram.com/reels/audio/123456789/'))
    assert audio_exc.value.status_code == 422
    assert audio_exc.value.code == 'UNSUPPORTED_LINK'

    with pytest.raises(ApiError) as share_exc:
        validate_instagram_url(urlsplit('https://www.instagram.com/share/reel/abc12345/'))
    assert share_exc.value.status_code == 422
    assert share_exc.value.code == 'UNSUPPORTED_LINK'

    for invalid in (
        'https://www.instagram.com/',
        'https://www.instagram.com/instagram/',
        'https://www.instagram.com/reel/',
        'https://www.instagram.com/explore/',
    ):
        with pytest.raises(ApiError) as inv_exc:
            validate_instagram_url(urlsplit(invalid))
        assert inv_exc.value.status_code == 400
        assert inv_exc.value.code == 'INVALID_URL'


def test_instagram_error_mapping_and_lookup_shapes():
    rate_err = map_ytdlp_error('ERROR: [Instagram] abc: HTTP Error 429: Too Many Requests / Please wait a few minutes', platform='instagram')
    assert rate_err.status_code == 503
    assert rate_err.code == 'PROVIDER_UNAVAILABLE'
    assert 'Instagram' in rate_err.message

    photo_err = map_ytdlp_error('ERROR: [Instagram] BsOGulcndj-: There is no video in this post', platform='instagram')
    assert photo_err.status_code == 422
    assert photo_err.code == 'VIDEO_NOT_AVAILABLE'
    assert 'photo-only' in photo_err.message

    empty_err = map_ytdlp_error('ERROR: [Instagram] xyz: Instagram sent an empty media response. Use --cookies', platform='instagram')
    assert empty_err.status_code == 403
    assert empty_err.code == 'LOGIN_REQUIRED'

    deleted_err = map_ytdlp_error('ERROR: [Instagram] xyz: HTTP Error 404: Not Found', platform='instagram')
    assert deleted_err.status_code == 404
    assert deleted_err.code == 'VIDEO_NOT_FOUND'

    unsupported_err = map_ytdlp_error('ERROR: Unsupported URL: https://www.instagram.com/foo', platform='instagram')
    assert unsupported_err.status_code == 422
    assert unsupported_err.code == 'UNSUPPORTED_LINK'

    app_cfg = config(enable_yt_dlp=True)
    provider = YtDlpVideoProvider(app_cfg)

    # Trimmed title/caption + real qualities on Reel
    reel_info = {
        'id': 'Chunk8-jurw',
        'title': '  Video   by instagram \n ',
        'description': '  Caption line 1\nCaption line 2  ',
        'thumbnail': 'https://scontent.cdninstagram.com/v/thumb.jpg',
        'duration': 19.0,
        'ext': 'mp4',
        'formats': [
            {'width': 720, 'height': 1280, 'vcodec': 'avc1', 'filesize': 2_400_000},
            {'width': 480, 'height': 854, 'vcodec': 'avc1', 'filesize': 1_100_000},
        ],
    }
    with patch.object(provider, '_run_subprocess', new=AsyncMock(return_value=(json.dumps(reel_info).encode(), b''))):
        res = run(provider.lookup(urlsplit('https://www.instagram.com/reel/Chunk8-jurw/')))
    assert res.platform == 'instagram'
    assert res.title == 'Video by instagram'
    assert res.description == 'Caption line 1\nCaption line 2'
    assert res.thumbnail_url == 'https://scontent.cdninstagram.com/v/thumb.jpg'
    assert [q.id for q in res.qualities] == ['1280p', '854p']
    assert res.qualities[0].file_size_bytes == 2_400_000

    # Carousel post with a video entry picks the video entry cleanly
    carousel_info = {
        '_type': 'playlist',
        'id': 'BQ0eAlwhDrw',
        'title': 'Post by instagram',
        'entries': [
            {'id': 'img1', 'ext': 'jpg', 'formats': []},
            {
                'id': 'vid2',
                'ext': 'mp4',
                'thumbnail': 'https://scontent.cdninstagram.com/v/vid2.jpg',
                'formats': [{'width': 640, 'height': 640, 'vcodec': 'avc1', 'filesize': 900_000}],
            },
        ],
    }
    with patch.object(provider, '_run_subprocess', new=AsyncMock(return_value=(json.dumps(carousel_info).encode(), b''))):
        cres = run(provider.lookup(urlsplit('https://www.instagram.com/p/BQ0eAlwhDrw/')))
    assert cres.platform == 'instagram'
    assert cres.title == 'Post by instagram'
    assert cres.thumbnail_url == 'https://scontent.cdninstagram.com/v/vid2.jpg'
    assert [q.id for q in cres.qualities] == ['640p']

    # Photo-only carousel fails honestly
    photo_carousel = {
        '_type': 'playlist',
        'id': 'photo123',
        'entries': [{'id': 'img1', 'ext': 'jpg', 'formats': []}],
    }
    with patch.object(provider, '_run_subprocess', new=AsyncMock(return_value=(json.dumps(photo_carousel).encode(), b''))):
        with pytest.raises(ApiError) as photo_exc:
            run(provider.lookup(urlsplit('https://www.instagram.com/p/photo12345/')))
    assert photo_exc.value.status_code == 422
    assert photo_exc.value.code == 'VIDEO_NOT_AVAILABLE'



def test_validate_x_url_accepts_status_paths_and_rejects_invalid():
    for valid in (
        'https://x.com/SpaceX/status/2077785645645209727',
        'https://twitter.com/BrooklynNets/status/1349794411333394432?s=20',
        'https://mobile.twitter.com/BrooklynNets/status/1349794411333394432/video/1',
        'https://x.com/i/web/status/1349794411333394432',
        'https://x.com/i/status/1349794411333394432',
        'https://twitter.com/user/statuses/1349794411333394432',
    ):
        validate_x_url(urlsplit(valid))

    for unsupported in (
        'https://x.com/i/spaces/1abc234',
        'https://twitter.com/i/broadcasts/1xyz999',
    ):
        with pytest.raises(ApiError) as unsup_exc:
            validate_x_url(urlsplit(unsupported))
        assert unsup_exc.value.status_code == 422
        assert unsup_exc.value.code == 'UNSUPPORTED_LINK'

    for invalid in (
        'https://x.com/',
        'https://x.com/SpaceX',
        'https://x.com/SpaceX/status/',
        'https://x.com/SpaceX/status/notanumber',
        'https://x.com/x/status/9999999999999999999',
        'https://x.com/explore',
    ):
        with pytest.raises(ApiError) as inv_exc:
            validate_x_url(urlsplit(invalid))
        assert inv_exc.value.status_code == 400
        assert inv_exc.value.code == 'INVALID_URL'


def test_x_error_mapping_and_lookup_shapes():
    no_vid = map_ytdlp_error('ERROR: [twitter] 20: No video could be found in this tweet', platform='x')
    assert no_vid.status_code == 422
    assert no_vid.code == 'VIDEO_NOT_AVAILABLE'
    assert 'X (Twitter)' in no_vid.message

    protected = map_ytdlp_error('ERROR: [twitter] 123: You are not authorized to view this protected tweet', platform='x')
    assert protected.status_code == 403
    assert protected.code == 'LOGIN_REQUIRED'

    nsfw = map_ytdlp_error('ERROR: [twitter] 123: NSFW tweet requires authentication', platform='x')
    assert nsfw.status_code == 403
    assert nsfw.code == 'LOGIN_REQUIRED'

    deleted = map_ytdlp_error('ERROR: [twitter] 123: Requested tweet is unavailable', platform='x')
    assert deleted.status_code == 404
    assert deleted.code == 'VIDEO_NOT_FOUND'

    guest_block = map_ytdlp_error('ERROR: [twitter] 123: Could not retrieve guest token', platform='x')
    assert guest_block.status_code == 503
    assert guest_block.code == 'PROVIDER_BLOCKED'
    assert 'X (Twitter)' in guest_block.message

    rate_limit = map_ytdlp_error('ERROR: [twitter] 123: HTTP Error 429: Too Many Requests', platform='x')
    assert rate_limit.status_code == 503
    assert rate_limit.code == 'PROVIDER_UNAVAILABLE'
    assert 'X (Twitter)' in rate_limit.message

    # Ensure 'webpage' does not falsely trigger age-restriction 403
    webpage_err = map_ytdlp_error('ERROR: [twitter:amplify] 1: Unable to download webpage: HTTP Error 500: Domain Not Found', platform='x')
    assert webpage_err.status_code == 404

    app_cfg = config(enable_yt_dlp=True)
    provider = YtDlpVideoProvider(app_cfg)
    x_info = {
        'id': '1623274794488659969',
        'title': '  Creator - Sample X Clip \n ',
        'description': '  Sample tweet body  ',
        'thumbnail': 'https://pbs.twimg.com/ext_tw_video_thumb/1623274794488659969/pu/img/thumb.jpg',
        'duration': 8.033,
        'ext': 'mp4',
        'formats': [
            {'width': 720, 'height': 1278, 'vcodec': 'avc1', 'filesize': 2_184_975},
            {'width': 480, 'height': 852, 'vcodec': 'avc1', 'filesize': 953_918},
            {'width': 320, 'height': 568, 'vcodec': 'avc1', 'filesize': 634_607},
        ],
    }
    with patch.object(provider, '_run_subprocess', new=AsyncMock(return_value=(json.dumps(x_info).encode(), b''))):
        res = run(provider.lookup(urlsplit('https://x.com/creator/status/1623739803874349067')))
    assert res.platform == 'x'
    assert res.title == 'Creator - Sample X Clip'
    assert res.description == 'Sample tweet body'
    assert res.thumbnail_url == 'https://pbs.twimg.com/ext_tw_video_thumb/1623274794488659969/pu/img/thumb.jpg'
    assert [q.id for q in res.qualities] == ['1278p', '852p', '568p']
    assert res.qualities[0].file_size_bytes == 2_184_975



def test_validate_pinterest_url_accepts_pin_paths_and_rejects_invalid_and_short_links():
    for valid in (
        'https://www.pinterest.com/pin/664281013778109217/',
        'https://pinterest.com/pin/1084663891475263837/',
        'https://co.pinterest.com/pin/824721750502199491/',
        'https://pinterest.com/pin/dive-into-serenity-video--2885187256207927',
    ):
        validate_pinterest_url(urlsplit(valid))

    with pytest.raises(ApiError) as short_exc:
        validate_pinterest_url(urlsplit('https://pin.it/abc1234'))
    assert short_exc.value.status_code == 422
    assert short_exc.value.code == 'UNSUPPORTED_LINK'

    for invalid in (
        'https://www.pinterest.com/',
        'https://www.pinterest.com/pinterest/',
        'https://www.pinterest.com/pin/',
        'https://www.pinterest.com/pin/notanumber/',
        'https://www.pinterest.com/user/my-board/',
    ):
        with pytest.raises(ApiError) as inv_exc:
            validate_pinterest_url(urlsplit(invalid))
        assert inv_exc.value.status_code == 400
        assert inv_exc.value.code == 'INVALID_URL'


def test_pinterest_error_mapping_and_lookup_shapes():
    img_only = map_ytdlp_error('ERROR: [Pinterest] 99360735500167749: No video formats found!', platform='pinterest')
    assert img_only.status_code == 422
    assert img_only.code == 'VIDEO_NOT_AVAILABLE'
    assert 'image-only' in img_only.message

    deleted = map_ytdlp_error('ERROR: [Pinterest] 999: Unable to download JSON metadata: HTTP Error 404: Not Found', platform='pinterest')
    assert deleted.status_code == 404
    assert deleted.code == 'VIDEO_NOT_FOUND'

    private_err = map_ytdlp_error('ERROR: [Pinterest] 123: HTTP Error 401: Unauthorized', platform='pinterest')
    assert private_err.status_code == 403
    assert private_err.code == 'LOGIN_REQUIRED'

    rate_err = map_ytdlp_error('ERROR: [Pinterest] 123: HTTP Error 429: Too Many Requests', platform='pinterest')
    assert rate_err.status_code == 503
    assert rate_err.code == 'PROVIDER_UNAVAILABLE'
    assert 'Pinterest' in rate_err.message

    app_cfg = config(enable_yt_dlp=True)
    provider = YtDlpVideoProvider(app_cfg)
    pin_info = {
        'id': '664281013778109217',
        'title': '  Origami   Craft \n ',
        'description': '  Step-by-step origami video pin  ',
        'thumbnail': 'https://i.pinimg.com/originals/thumb.jpg',
        'duration': 57.7,
        'ext': 'mp4',
        'formats': [
            {'width': 1080, 'height': 1920, 'vcodec': 'avc1', 'filesize': 18_403_864},
            {'width': 720, 'height': 1280, 'vcodec': 'avc1', 'filesize': 9_200_000},
            {'width': 360, 'height': 640, 'vcodec': 'avc1', 'filesize': 3_100_000},
        ],
    }
    with patch.object(provider, '_run_subprocess', new=AsyncMock(return_value=(json.dumps(pin_info).encode(), b''))):
        res = run(provider.lookup(urlsplit('https://www.pinterest.com/pin/664281013778109217/')))
    assert res.platform == 'pinterest'
    assert res.title == 'Origami Craft'
    assert res.description == 'Step-by-step origami video pin'
    assert res.thumbnail_url == 'https://i.pinimg.com/originals/thumb.jpg'
    assert [q.id for q in res.qualities] == ['1920p', '1280p', '640p']
    assert res.qualities[0].file_size_bytes == 18_403_864



def test_reddit_is_disabled_in_supported_hosts_and_health():
    from app.providers.ytdlp_provider import SUPPORTED_HOSTS

    assert 'reddit.com' not in SUPPORTED_HOSTS
    assert 'redd.it' not in SUPPORTED_HOSTS


def test_youtube_player_client_fallback_chain_and_backoff_retry():
    from app.providers.ytdlp_provider import YOUTUBE_PLAYER_CLIENT_CHAIN

    app_cfg = config(enable_yt_dlp=True)
    provider = YtDlpVideoProvider(app_cfg, retry_backoff_seconds=0.0)
    calls: list[list[str]] = []
    yt_info = {
        'id': 'jNQXAC9IVRw',
        'title': 'Me at the zoo',
        'formats': [{'width': 320, 'height': 240, 'vcodec': 'avc1', 'filesize': 500_000}],
    }

    async def fake_subproc(args, _timeout, platform='video'):
        calls.append(args)
        if len(calls) < 4:
            raise ApiError(503, 'PROVIDER_BLOCKED', 'YouTube is temporarily blocking this request, please try again shortly.')
        return json.dumps(yt_info).encode(), b''

    with patch.object(provider, '_run_subprocess', side_effect=fake_subproc):
        res = run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=jNQXAC9IVRw')))

    assert res.video_id == 'jNQXAC9IVRw'
    assert len(calls) == 4
    for idx, expected_client in enumerate(YOUTUBE_PLAYER_CLIENT_CHAIN):
        assert f'youtube:player_client={expected_client}' in calls[idx]


def test_youtube_final_backoff_retry_then_honest_503_and_no_retry_on_private():
    app_cfg = config(enable_yt_dlp=True)
    provider = YtDlpVideoProvider(app_cfg, retry_backoff_seconds=0.0)
    calls: list[list[str]] = []

    async def always_blocked(args, _timeout, platform='video'):
        calls.append(args)
        raise ApiError(503, 'PROVIDER_BLOCKED', 'YouTube is temporarily blocking this request, please try again shortly.')

    with patch.object(provider, '_run_subprocess', side_effect=always_blocked):
        with pytest.raises(ApiError) as exc:
            run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=jNQXAC9IVRw')))
    assert exc.value.status_code == 503
    assert exc.value.code == 'PROVIDER_BLOCKED'
    # 4 fallback clients + 1 final backoff retry = 5 attempts total
    assert len(calls) == 5

    # Private / login-only errors must NOT retry
    private_calls: list[list[str]] = []

    async def always_private(args, _timeout, platform='video'):
        private_calls.append(args)
        raise ApiError(403, 'LOGIN_REQUIRED', 'This video requires login or is private/restricted on the source platform.')

    with patch.object(provider, '_run_subprocess', side_effect=always_private):
        with pytest.raises(ApiError) as priv_exc:
            run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=jNQXAC9IVRw')))
    assert priv_exc.value.status_code == 403
    assert priv_exc.value.code == 'LOGIN_REQUIRED'
    assert len(private_calls) == 1


def test_lookup_cache_reuses_successful_youtube_lookup_across_url_variants_and_stricter_lookup_rate_limit():
    from fastapi.testclient import TestClient
    from app.main import create_app
    from app.providers.base import ProviderLookup, VideoQuality

    app = create_app(config(enable_yt_dlp=True, rate_limit_limit=60, lookup_rate_limit_limit=3, lookup_cache_ttl_ms=180_000))
    mock_lookup = AsyncMock(
        return_value=ProviderLookup(
            platform='youtube',
            video_id='jNQXAC9IVRw',
            source_label='yt-dlp (Youtube)',
            qualities=[VideoQuality(id='240p', label='240p', available=True)],
            reported_formats=[{'width': 320, 'height': 240}],
            title='Me at the zoo',
            webpage_url='https://www.youtube.com/watch?v=jNQXAC9IVRw',
        )
    )
    app.state.videos._ytdlp_provider.lookup = mock_lookup

    with TestClient(app) as client:
        r1 = client.post('/api/videos/lookup', json={'url': 'https://www.youtube.com/watch?v=jNQXAC9IVRw'})
        assert r1.status_code == 201
        assert r1.headers['x-ratelimit-limit'] == '3'
        # Equivalent Shorts and youtu.be URLs hit the same 3-minute cache entry
        r2 = client.post('/api/videos/lookup', json={'url': 'https://www.youtube.com/shorts/jNQXAC9IVRw'})
        assert r2.status_code == 201
        r3 = client.post('/api/videos/lookup', json={'url': 'https://youtu.be/jNQXAC9IVRw'})
        assert r3.status_code == 201
        # Only 1 upstream yt-dlp call made across all 3 equivalent YouTube URLs!
        assert mock_lookup.await_count == 1
        # 4th lookup within window hits stricter per-IP lookup rate limit (3/min), while health stays open
        r4 = client.post('/api/videos/lookup', json={'url': 'https://www.youtube.com/watch?v=aqz-KE-bpKQ'})
        assert r4.status_code == 429
        assert client.get('/api/health').status_code == 200


def test_youtube_pot_provider_wired_only_for_pot_clients_and_graceful_when_unreachable():
    app_cfg = config(enable_yt_dlp=True, ytdlp_pot_provider_base_url='http://pot-provider:4416/')
    provider = YtDlpVideoProvider(app_cfg, retry_backoff_seconds=0.0)
    calls: list[list[str]] = []
    yt_info = {
        'id': 'jNQXAC9IVRw',
        'title': 'Me at the zoo',
        'formats': [{'width': 320, 'height': 240, 'vcodec': 'avc1'}],
    }

    async def fail_first_two(args, _timeout, platform='video'):
        calls.append(args)
        if len(calls) <= 2:
            raise ApiError(503, 'PROVIDER_BLOCKED', 'YouTube is temporarily blocking this request, please try again shortly.')
        return json.dumps(yt_info).encode(), b''

    with patch.object(provider, '_is_pot_provider_reachable', new=AsyncMock(return_value=True)), patch.object(
        provider, '_run_subprocess', side_effect=fail_first_two
    ):
        res = run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=jNQXAC9IVRw')))

    assert res.video_id == 'jNQXAC9IVRw'
    assert len(calls) == 3
    # android_vr,visionos and tv_downgraded,ios_producer run first WITHOUT pot-provider arg
    assert 'youtubepot-bgutilhttp:base_url=http://pot-provider:4416' not in calls[0]
    assert 'youtubepot-bgutilhttp:base_url=http://pot-provider:4416' not in calls[1]
    # mweb,web_safari receives the bgutil HTTP base_url arg
    assert 'youtube:player_client=mweb,web_safari' in calls[2]
    assert 'youtubepot-bgutilhttp:base_url=http://pot-provider:4416' in calls[2]

    # When sidecar is unreachable, graceful fallback still runs without crashing and omits base_url
    calls_down: list[list[str]] = []

    async def fail_first_two_down(args, _timeout, platform='video'):
        calls_down.append(args)
        if len(calls_down) <= 2:
            raise ApiError(503, 'PROVIDER_BLOCKED', 'YouTube is temporarily blocking this request, please try again shortly.')
        return json.dumps(yt_info).encode(), b''

    with patch.object(provider, '_is_pot_provider_reachable', new=AsyncMock(return_value=False)), patch.object(
        provider, '_run_subprocess', side_effect=fail_first_two_down
    ):
        res2 = run(provider.lookup(urlsplit('https://www.youtube.com/watch?v=jNQXAC9IVRw')))
    assert res2.video_id == 'jNQXAC9IVRw'
    assert all('youtubepot-bgutilhttp' not in arg for arg in calls_down[2])

    # Non-YouTube platforms must NEVER invoke pot-provider check or pass pot-provider args
    non_yt_calls: list[list[str]] = []
    pot_mock = AsyncMock(return_value=True)
    fb_info = {'id': '12345', 'title': 'FB clip', 'formats': [{'width': 720, 'height': 1280, 'vcodec': 'avc1'}]}

    async def fake_fb(args, _timeout, platform='video'):
        non_yt_calls.append(args)
        return json.dumps(fb_info).encode(), b''

    with patch.object(provider, '_is_pot_provider_reachable', new=pot_mock), patch.object(
        provider, '_run_subprocess', side_effect=fake_fb
    ):
        fb_res = run(provider.lookup(urlsplit('https://www.facebook.com/watch/?v=12345')))
    assert fb_res.platform == 'facebook'
    assert pot_mock.await_count == 0
    assert all('youtubepot-bgutilhttp' not in arg for arg in non_yt_calls[0])
