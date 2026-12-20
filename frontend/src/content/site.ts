import { ClipboardPaste, Download, Laptop, Link2, ListVideo, LockKeyhole, Monitor, Smartphone, Tablet, Timer, type LucideIcon } from 'lucide-react';

export type FaqItem = { question: string; answer: string };

export const homeFaq: FaqItem[] = [
  {
    question: 'How do I download a public video with ReelFetch?',
    answer: 'Paste a public link from Facebook, YouTube, TikTok, Instagram, X (Twitter), or Pinterest into the box at the top of this page and select Find Video. Choose one of the real qualities returned by that source and click Download to save the MP4 through your browser.',
  },
  {
    question: 'Is ReelFetch free and do I need an account?',
    answer: 'Yes, ReelFetch is free to use in your browser with no account, subscription, or software install required. Optional Progressive Web App (PWA) installation is available from your browser menu if you want a home-screen shortcut.',
  },
  {
    question: 'Which six platforms work on ReelFetch?',
    answer: 'ReelFetch currently supports public videos from Facebook (Watch and Reels), YouTube (videos and Shorts), TikTok, Instagram (public Reels and video posts), X (Twitter), and Pinterest (public video pins).',
  },
  {
    question: 'How does ReelFetch choose video quality?',
    answer: 'ReelFetch only lists the genuine resolutions that the source platform returns—up to 2160p on YouTube when provided—and merges separate video and audio into MP4 with FFmpeg when required. Missing resolutions are never invented or upscaled.',
  },
  {
    question: 'Can I download private, login-only, or copyrighted videos without permission?',
    answer: 'No. ReelFetch only checks publicly accessible URLs without signing into accounts or bypassing privacy controls, and you should only save videos you created yourself or have clear permission from the rights holder to keep.',
  },
];

export const fullFaq: FaqItem[] = [
  {
    question: 'What happens to the video URL and temporary files after I download?',
    answer: 'Lookup records expire from server memory after 10 minutes (600 seconds), and any temporary file created while preparing or merging a stream is deleted immediately once your transfer completes, fails, or times out. ReelFetch never archives or hosts copies of user downloads.',
  },
  {
    question: 'What is the maximum file size and download timeout?',
    answer: 'Individual downloads are capped at 512 MB with a 120-second server preparation window so streaming stays fast and reliable for everyone. For very long 4K or 1080p videos that exceed 512 MB, pick a smaller listed resolution such as 720p or 480p.',
  },
  {
    question: 'Why do some downloads take a few extra seconds before my browser starts saving?',
    answer: 'Platforms such as YouTube, Instagram, and Pinterest often store high-resolution video and audio as separate DASH or HLS streams. ReelFetch downloads both tracks and merges them into a single standard MP4 with FFmpeg on the server before streaming the file to your browser.',
  },
  {
    question: 'Where do downloaded MP4 files go on Android, iPhone, and desktop browsers?',
    answer: 'On Android Chrome and desktop browsers (Chrome, Firefox, Edge, Safari), MP4 files stream straight into your default Downloads folder. On iPhone Safari, iOS stores downloads in the Files app under Downloads; open the file and tap Share, then Save Video to add it to Photos.',
  },
  {
    question: 'Why does a video sometimes show only Original / Best available instead of 1080p or 4K?',
    answer: 'Some posts—especially older clips or mobile-compressed Reels—only expose a single progressive MP4 stream from the source server. When only one stream exists, ReelFetch displays a single Original / Best available download button rather than faking multiple quality choices.',
  },
  {
    question: 'Do I need to install a browser extension or desktop app to use ReelFetch?',
    answer: 'No. ReelFetch runs completely in your mobile or desktop web browser using native browser downloads, so you never have to install third-party browser extensions or executable installers.',
  },
  {
    question: 'Does ReelFetch add watermarks or re-encode my videos?',
    answer: 'No. ReelFetch never adds its own logo, text overlay, or watermark, and it avoids unnecessary video re-encoding—either streaming the source MP4 directly or remuxing separate audio and video tracks cleanly with FFmpeg.',
  },
  {
    question: 'Why did a public link return a temporary rate-limit or blocked error?',
    answer: 'Source platforms occasionally apply short-lived bot checks or IP rate limits to unauthenticated server lookups. Confirm the post still opens in a logged-out incognito tab, wait 30 to 60 seconds, and try Find Video again.',
  },
  {
    question: 'Why aren’t login-gated platforms or private Stories listed on ReelFetch?',
    answer: 'Some services require an authenticated account session for server requests. Because ReelFetch never collects social logins, uses session cookies, or bypasses access walls, we only enable platforms where unauthenticated public links work reliably.',
  },
  {
    question: 'How can copyright holders request URL blocking or submit a DMCA notice?',
    answer: 'ReelFetch does not host media files, but rights holders or authorized agents can email dmca@reelfetch.com with the copyrighted work details and exact URLs to review or block. Complete details and response timeframes are listed on our Copyright & DMCA Policy page.',
  },
];

export const steps: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Link2, title: 'Copy the video link', text: 'Copy the public URL of a video, Reel, Short, or video pin from a supported platform such as Facebook, YouTube, TikTok, Instagram, X, or Pinterest.' },
  { icon: ClipboardPaste, title: 'Paste and find video', text: 'Paste the link into the box above and choose Find Video to see the qualities that source returns.' },
  { icon: Download, title: 'Save a listed file', text: 'Choose one of the listed qualities and download it directly through your browser.' },
];

export const features: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Link2, title: 'Direct platform pages', text: 'Use the downloader on the homepage or directly on each active platform guide page.' },
  { icon: Smartphone, title: 'Mobile & desktop ready', text: 'Clean, responsive interface designed for iPhone, Android, tablets, and desktop browsers.' },
  { icon: ListVideo, title: 'Genuine quality options', text: 'Lists only the resolutions the source actually provides, merging video and audio into MP4 when needed.' },
  { icon: Timer, title: 'Native browser streaming', text: 'Files stream directly through your browser download manager without buffering large videos in page memory.' },
  { icon: Monitor, title: 'Zero installation needed', text: 'Runs 100% online in your browser, with optional PWA home-screen support.' },
  { icon: LockKeyhole, title: 'No account required', text: 'Check public links without registering. Temporary files are removed after transfer. See our Privacy Policy for analytics and ad details.' },
];

export const devices: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Smartphone, title: 'Android phones', text: 'Use Chrome or another modern mobile browser. Saved files appear in your Downloads folder.' },
  { icon: Smartphone, title: 'iPhone', text: 'Safari streams downloads to the Files app (Downloads folder) on iOS.' },
  { icon: Tablet, title: 'Tablets', text: 'Uses the full responsive layout in Safari or Chrome with no separate app required.' },
  { icon: Laptop, title: 'Desktop browsers', text: 'Check links and download MP4 files directly in Chrome, Firefox, Edge, or Safari.' },
];
