"""YouTube links, reduced to the one thing worth storing.

A teacher pastes whatever their phone gave them — `youtu.be/ID`, a `watch?v=`
with a playlist and a timestamp hanging off it, a Shorts URL, sometimes the
whole embed tag. All of those are the same eleven characters, and storing the
paste means the player has to re-parse it on every render and the panel cannot
tell two copies of one video apart.

So the id is extracted once, on the way in, and everything downstream is built
from it. An unparseable link is rejected at the serializer rather than stored
and discovered to be broken by the first school that clicks it.
"""

import re

# The eleven-character id, wherever it hides. Ordered: the most specific host
# patterns first, so `youtu.be/ID?t=30` does not fall through to the loose one.
_PATTERNS = (
    re.compile(r"youtu\.be/([A-Za-z0-9_-]{11})"),
    re.compile(r"youtube\.com/shorts/([A-Za-z0-9_-]{11})"),
    re.compile(r"youtube\.com/embed/([A-Za-z0-9_-]{11})"),
    re.compile(r"youtube\.com/live/([A-Za-z0-9_-]{11})"),
    re.compile(r"[?&]v=([A-Za-z0-9_-]{11})"),
)


def youtube_id(url: str) -> str:
    """The video id, or "" if this is not a YouTube link we recognise."""
    text = (url or "").strip()
    if not text:
        return ""
    # A bare id, pasted on its own. Common enough to be worth accepting.
    if re.fullmatch(r"[A-Za-z0-9_-]{11}", text):
        return text
    for pattern in _PATTERNS:
        found = pattern.search(text)
        if found:
            return found.group(1)
    return ""


def watch_url(video_id: str) -> str:
    return f"https://www.youtube.com/watch?v={video_id}" if video_id else ""


def embed_url(video_id: str) -> str:
    """What an <iframe> wants. `-nocookie` because the viewer is often a minor's
    parent and we are not setting a tracking cookie on their behalf."""
    return f"https://www.youtube-nocookie.com/embed/{video_id}" if video_id else ""


def thumbnail_url(video_id: str) -> str:
    return f"https://i.ytimg.com/vi/{video_id}/hqdefault.jpg" if video_id else ""
