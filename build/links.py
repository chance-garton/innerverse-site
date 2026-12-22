"""The links page (/links), added 2026-12-09 (Chance: our own version of Linktree for the socials).

One page to put in every social profile's bio. It is built for a phone visitor who has just
seen a clip: the logo, a Spotify follow button and the socials, the newest episodes in a
swipeable row that moves on by itself, then Chance himself with
the way to book a session, Plus+, three small tiles (app, archive, short clips), and the other places
to watch and listen. No site nav or footer, so nothing competes with the buttons.
Booking always goes to /biofield-tuning, never straight to the scheduler.

The logo at the top is alive (Chance, 2026-12-09: subtle crackling electricity, energy flowing
in the background, a gentle pulsing glow, made in code): src/js/links.js draws on a small canvas
behind the still logo and CSS breathes the glow. A visitor who asks for reduced motion gets the
still logo alone.

An upcoming YouTube premiere (Chance, 2026-12-21: promo clips say "link in bio", so the bio link
has to show the next premiere) gets its own card right under the socials, above the newest
episodes. The data is innerverse-data youtube-premieres.json, which a job there refreshes every
15 minutes from the channel's feed, and a commit there rebuilds the site, so a premiere appears
here soon after it is scheduled in YouTube Studio with no step by hand. The card opens the video
on YouTube, where a visitor can tap "Notify me". src/js/links.js shows the time in the visitor's
own time zone, counts down, turns the card to "Live now" at the start, and takes it away 20
minutes after the premiere ends (the data carries its length when known: Chance, 2026-12-22, "brings
down the premiere card a little while after it airs"), or three hours after the start when the length
is not known. Two premieres on one day each get a card and each goes on its own timing. An episode page that is up before its premiere (data/premieres.json) stays out of
the newest-episodes row until the premiere.

The newest episodes come from episodes-index.json at build time (the hourly build keeps it
current). For a signed-in Plus+ member (site.js marks html.iv-plus-member) each episode card
opens its /plus page when there is one and the Plus+ button reads "Your Plus+ episodes";
both versions are in the HTML and CSS shows the right one.

Brand icons: Simple Icons (CC0), simple-icons.org.
"""
import datetime
from zoneinfo import ZoneInfo

from common import LIVE_ORIGIN, LOGO_URL, esc, head, iv_img, json_ld, page, pending_premieres, plain, share_image, url

ICON = {
'applepodcasts' : 'M5.34 0A5.328 5.328 0 000 5.34v13.32A5.328 5.328 0 005.34 24h13.32A5.328 5.328 0 0024 18.66V5.34A5.328 5.328 0 0018.66 0zm6.525 2.568c2.336 0 4.448.902 6.056 2.587 1.224 1.272 1.912 2.619 2.264 4.392.12.59.12 2.2.007 2.864a8.506 8.506 0 01-3.24 5.296c-.608.46-2.096 1.261-2.336 1.261-.088 0-.096-.091-.056-.46.072-.592.144-.715.48-.856.536-.224 1.448-.874 2.008-1.435a7.644 7.644 0 002.008-3.536c.208-.824.184-2.656-.048-3.504-.728-2.696-2.928-4.792-5.624-5.352-.784-.16-2.208-.16-3 0-2.728.56-4.984 2.76-5.672 5.528-.184.752-.184 2.584 0 3.336.456 1.832 1.64 3.512 3.192 4.512.304.2.672.408.824.472.336.144.408.264.472.856.04.36.03.464-.056.464-.056 0-.464-.176-.896-.384l-.04-.03c-2.472-1.216-4.056-3.274-4.632-6.012-.144-.706-.168-2.392-.03-3.04.36-1.74 1.048-3.1 2.192-4.304 1.648-1.737 3.768-2.656 6.128-2.656zm.134 2.81c.409.004.803.04 1.106.106 2.784.62 4.76 3.408 4.376 6.174-.152 1.114-.536 2.03-1.216 2.88-.336.43-1.152 1.15-1.296 1.15-.023 0-.048-.272-.048-.603v-.605l.416-.496c1.568-1.878 1.456-4.502-.256-6.224-.664-.67-1.432-1.064-2.424-1.246-.64-.118-.776-.118-1.448-.008-1.02.167-1.81.562-2.512 1.256-1.72 1.704-1.832 4.342-.264 6.222l.413.496v.608c0 .336-.027.608-.06.608-.03 0-.264-.16-.512-.36l-.034-.011c-.832-.664-1.568-1.842-1.872-2.997-.184-.698-.184-2.024.008-2.72.504-1.878 1.888-3.335 3.808-4.019.41-.145 1.133-.22 1.814-.211zm-.13 2.99c.31 0 .62.06.844.178.488.253.888.745 1.04 1.259.464 1.578-1.208 2.96-2.72 2.254h-.015c-.712-.331-1.096-.956-1.104-1.77 0-.733.408-1.371 1.112-1.745.224-.117.534-.176.844-.176zm-.011 4.728c.988-.004 1.706.349 1.97.97.198.464.124 1.932-.218 4.302-.232 1.656-.36 2.074-.68 2.356-.44.39-1.064.498-1.656.288h-.003c-.716-.257-.87-.605-1.164-2.644-.341-2.37-.416-3.838-.218-4.302.262-.616.974-.966 1.97-.97z',
'instagram' : 'M7.0301.084c-1.2768.0602-2.1487.264-2.911.5634-.7888.3075-1.4575.72-2.1228 1.3877-.6652.6677-1.075 1.3368-1.3802 2.127-.2954.7638-.4956 1.6365-.552 2.914-.0564 1.2775-.0689 1.6882-.0626 4.947.0062 3.2586.0206 3.6671.0825 4.9473.061 1.2765.264 2.1482.5635 2.9107.308.7889.72 1.4573 1.388 2.1228.6679.6655 1.3365 1.0743 2.1285 1.38.7632.295 1.6361.4961 2.9134.552 1.2773.056 1.6884.069 4.9462.0627 3.2578-.0062 3.668-.0207 4.9478-.0814 1.28-.0607 2.147-.2652 2.9098-.5633.7889-.3086 1.4578-.72 2.1228-1.3881.665-.6682 1.0745-1.3378 1.3795-2.1284.2957-.7632.4966-1.636.552-2.9124.056-1.2809.0692-1.6898.063-4.948-.0063-3.2583-.021-3.6668-.0817-4.9465-.0607-1.2797-.264-2.1487-.5633-2.9117-.3084-.7889-.72-1.4568-1.3876-2.1228C21.2982 1.33 20.628.9208 19.8378.6165 19.074.321 18.2017.1197 16.9244.0645 15.6471.0093 15.236-.005 11.977.0014 8.718.0076 8.31.0215 7.0301.0839m.1402 21.6932c-1.17-.0509-1.8053-.2453-2.2287-.408-.5606-.216-.96-.4771-1.3819-.895-.422-.4178-.6811-.8186-.9-1.378-.1644-.4234-.3624-1.058-.4171-2.228-.0595-1.2645-.072-1.6442-.079-4.848-.007-3.2037.0053-3.583.0607-4.848.05-1.169.2456-1.805.408-2.2282.216-.5613.4762-.96.895-1.3816.4188-.4217.8184-.6814 1.3783-.9003.423-.1651 1.0575-.3614 2.227-.4171 1.2655-.06 1.6447-.072 4.848-.079 3.2033-.007 3.5835.005 4.8495.0608 1.169.0508 1.8053.2445 2.228.408.5608.216.96.4754 1.3816.895.4217.4194.6816.8176.9005 1.3787.1653.4217.3617 1.056.4169 2.2263.0602 1.2655.0739 1.645.0796 4.848.0058 3.203-.0055 3.5834-.061 4.848-.051 1.17-.245 1.8055-.408 2.2294-.216.5604-.4763.96-.8954 1.3814-.419.4215-.8181.6811-1.3783.9-.4224.1649-1.0577.3617-2.2262.4174-1.2656.0595-1.6448.072-4.8493.079-3.2045.007-3.5825-.006-4.848-.0608M16.953 5.5864A1.44 1.44 0 1 0 18.39 4.144a1.44 1.44 0 0 0-1.437 1.4424M5.8385 12.012c.0067 3.4032 2.7706 6.1557 6.173 6.1493 3.4026-.0065 6.157-2.7701 6.1506-6.1733-.0065-3.4032-2.771-6.1565-6.174-6.1498-3.403.0067-6.156 2.771-6.1496 6.1738M8 12.0077a4 4 0 1 1 4.008 3.9921A3.9996 3.9996 0 0 1 8 12.0077',
'odysee' : 'M11.965 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12 12 12 0 0 0-3.209-8.167 7.272 7.272 0 0 1-.799 3.218c-.548.957-2.281 2.77-3.264 3.699a.723.723 0 0 0 .056 1.104c.996.74 2.658 2.151 2.788 3.422.176 1.835 1.6 4.02 1.675 4.159a.67.67 0 0 1-.105.327 12.067 12.067 0 0 1-2.03 1.898 2.435 2.435 0 0 1-.807.126c-1.944-.04-1.526-1.866-1.712-2.905s-.78-3.085-2.716-2.788c0 0 .484 4.243-1.489 5.546s-5.843 2.27-6.55-.408 2.46-2.384 2.684-2.384c.223 0 2.233-.632 1.267-2.53-.967-1.898-2.01-3.5-2.01-3.5a11.37 11.37 0 0 0-2.735 1.285 5.42 5.42 0 0 0-1.061.82c-1.065 1.104-2.19 1.713-2.954 1.358a1.368 1.368 0 0 1-.32-.221A11.926 11.926 0 0 1 .1 13.503c.43-.641 2.082-2.038 3.696-2.906 1.304-.702 2.737-.988 3.118-1.355-.671-2.235-1.882-5.703.832-7.33C9.881.634 12.69-.142 13.77 2.958c1.08 3.1.802 3.796 1.267 3.796.465 0 1.608.223 2.09-1.75.356-1.445.574-2.685 1.379-3.087A12 12 0 0 0 12 0a12 12 0 0 0-.035 0zm-.498 2.125c-.353-.019-.78.05-1.303.224 0 0-1.895.52-1.749 2.53.13 1.777 1.08 2.753 3.053 2.01 1.972-.737 2.31-1.264 1.824-2.753-.364-1.117-.765-1.956-1.825-2.011zm.48.726a.249.249 0 0 1 .183.07 1.58 1.58 0 0 1 .232.346.253.253 0 0 1-.197.37.253.253 0 0 1-.233-.131 1.559 1.559 0 0 0-.148-.232.256.256 0 0 1 0-.353.249.249 0 0 1 .163-.07zm3.529.152a.22.22 0 0 1 .192.103.22.22 0 0 1-.07.305.22.22 0 1 1-.122-.408zM12.609 4.27a.253.253 0 0 1 .227.133 1.5 1.5 0 0 1 .102.982.253.253 0 0 1-.246.205h-.049a.253.253 0 0 1-.2-.295 1.013 1.013 0 0 0-.071-.697.253.253 0 0 1 .237-.328zm-8.035.552a.12.12 0 0 1 .029.003.12.12 0 1 1-.147.091.12.12 0 0 1 .118-.094zm15.77 3.419.273.539.593.12-.539.275-.123.592-.272-.539-.592-.123.538-.272zm-17.767.535a.22.22 0 0 1 .193.104.22.22 0 0 1-.07.304.22.22 0 1 1-.123-.408zm16.004 2.79a.258.258 0 0 1 .062.007.258.258 0 1 1-.31.195.258.258 0 0 1 .248-.202zM4.914 16.115a.17.17 0 0 1 .165.14.17.17 0 0 1-.137.197.17.17 0 1 1-.028-.337zm9.769 4.094a.2.2 0 0 1 .036.004.2.2 0 1 1-.233.15.2.2 0 0 1 .197-.154z',
'patreon' : 'M22.957 7.21c-.004-3.064-2.391-5.576-5.191-6.482-3.478-1.125-8.064-.962-11.384.604C2.357 3.231 1.093 7.391 1.046 11.54c-.039 3.411.302 12.396 5.369 12.46 3.765.047 4.326-4.804 6.068-7.141 1.24-1.662 2.836-2.132 4.801-2.618 3.376-.836 5.678-3.501 5.673-7.031Z',
'rumble' : 'M14.4528 13.5458c.8064-.6542.9297-1.8381.2756-2.6445a1.8802 1.8802 0 0 0-.2756-.2756 21.2127 21.2127 0 0 0-4.3121-2.776c-1.066-.51-2.256.2-2.4261 1.414a23.5226 23.5226 0 0 0-.14 5.5021c.116 1.23 1.292 1.964 2.372 1.492a19.6285 19.6285 0 0 0 4.5062-2.704v-.008zm6.9322-5.4002c2.0335 2.228 2.0396 5.637.014 7.8723A26.1487 26.1487 0 0 1 8.2946 23.846c-2.6848.6713-5.4168-.914-6.1662-3.5781-1.524-5.2002-1.3-11.0803.17-16.3045.772-2.744 3.3521-4.4661 6.0102-3.832 4.9242 1.174 9.5443 4.196 13.0764 8.0121v.002z',
'spotify' : 'M12 0C5.4 0 0 5.4 0 12s5.4 12 12 12 12-5.4 12-12S18.66 0 12 0zm5.521 17.34c-.24.359-.66.48-1.021.24-2.82-1.74-6.36-2.101-10.561-1.141-.418.122-.779-.179-.899-.539-.12-.421.18-.78.54-.9 4.56-1.021 8.52-.6 11.64 1.32.42.18.479.659.301 1.02zm1.44-3.3c-.301.42-.841.6-1.262.3-3.239-1.98-8.159-2.58-11.939-1.38-.479.12-1.02-.12-1.14-.6-.12-.48.12-1.021.6-1.141C9.6 9.9 15 10.561 18.72 12.84c.361.181.54.78.241 1.2zm.12-3.36C15.24 8.4 8.82 8.16 5.16 9.301c-.6.179-1.2-.181-1.38-.721-.18-.601.18-1.2.72-1.381 4.26-1.26 11.28-1.02 15.721 1.621.539.3.719 1.02.419 1.56-.299.421-1.02.599-1.559.3z',
'substack' : 'M22.539 8.242H1.46V5.406h21.08v2.836zM1.46 10.812V24L12 18.11 22.54 24V10.812H1.46zM22.54 0H1.46v2.836h21.08V0z',
'telegram' : 'M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z',
'tiktok' : 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z',
'youtube' : 'M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z',
}

SPOTIFY = "https://open.spotify.com/show/3PtsUrYFJiradha3biNf9Y"
# Spotify has its own button at the top of the page, so it is not repeated here.
WATCH = [
    ("YouTube", "youtube", "https://www.youtube.com/@InnerVersePodcast"),
    ("Apple Podcasts", "applepodcasts", "https://podcasts.apple.com/us/podcast/innerverse/id1066918535"),
    ("Rumble", "rumble", "https://rumble.com/c/InnerVerse"),
    ("Odysee", "odysee", "https://odysee.com/@innerverse:6"),
]
FOLLOW = [
    ("Instagram", "instagram", "https://www.instagram.com/innerversepodcast/"),
    ("TikTok", "tiktok", "https://www.tiktok.com/@innerversepodcast"),
    ("Telegram", "telegram", "https://t.me/innerversepodcast"),
    ("Substack", "substack", "https://innerversepodcast.substack.com"),
    ("Patreon", "patreon", "https://www.patreon.com/innerverse"),
]
APP = "https://circle.innerversepodcast.com/app/"

I_ARROW = '<svg class="ivlk-arrow" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>'
I_PLAY = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"></path></svg>'
I_STAR = '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3l-5.9 3.3 1.3-6.6-4.9-4.6 6.6-.8z"></path></svg>'
I_PHONE = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3"></rect><path d="M11 18.5h2"></path></svg>'
I_SEARCH = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>'
I_REELS = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="6" y="2.5" width="12" height="19" rx="3"></rect><path d="M10.5 9.5v5l4-2.5z" fill="currentColor"></path></svg>'

# The fine rings behind the logo: three orbits and a ring of ticks, drawn once.
RINGS = ('<svg class="ivlk-rings" viewBox="0 0 400 400" fill="none" stroke="currentColor" aria-hidden="true">'
         '<circle cx="200" cy="200" r="118" stroke-width="1" opacity=".55"></circle>'
         '<circle cx="200" cy="200" r="150" stroke-width="6" stroke-dasharray="1 12.09" opacity=".5"></circle>'
         '<circle cx="200" cy="200" r="168" stroke-width="1" opacity=".3"></circle>'
         '<circle cx="200" cy="200" r="197" stroke-width="1" stroke-dasharray="2 9" opacity=".22"></circle>'
         '<circle cx="200" cy="50" r="3" fill="currentColor" stroke="none" opacity=".8"></circle>'
         '<circle cx="349" cy="182" r="2" fill="currentColor" stroke="none" opacity=".6"></circle>'
         '<circle cx="94" cy="330" r="2.4" fill="currentColor" stroke="none" opacity=".5"></circle></svg>')

def logo_block():
    """The logo: a small canvas behind it (src/js/links.js draws the currents and sparks there)
    and the still on top: the transparent cutout, no disc around it. With reduced motion the canvas stays empty."""
    return ('<canvas class="ivlk-field" aria-hidden="true"></canvas>'
            '<span class="ivlk-logo-disc"><img class="ivlk-logo-still" src="' + esc(iv_img(LOGO_URL, 500))
            + '" alt="" width="160" height="160" fetchpriority="high"></span>')


def brand(key, size=22):
    return ('<svg viewBox="0 0 24 24" width="' + str(size) + '" height="' + str(size) + '" fill="currentColor" aria-hidden="true">'
            '<path d="' + ICON[key] + '"></path></svg>')


SLIDES = 5   # how many of the newest episodes the slider at the top shows


def latest(index, plus_eps, n=SLIDES):
    """The newest free episodes that are already out, newest first (a page that goes up before its
    premiere waits). Each comes with its /plus page's slug when it has one."""
    today = datetime.date.today().isoformat()
    held = pending_premieres()           # a page up before its premiere waits for it (the premiere card covers it)
    free = [e for e in index if "/episodes/" in (e.get("url") or "") and (e.get("date") or "") <= today
            and (e.get("url") or "").rstrip("/").rsplit("/", 1)[-1] not in held and e.get("slug") not in held]
    out = []
    for e in sorted(free, key=lambda x: x.get("date") or "", reverse=True)[:n]:
        slug = (e.get("url") or "").rstrip("/").rsplit("/", 1)[-1]
        plus = next((p["slug"] for p in plus_eps if p.get("freeSlug") in (slug, e["slug"]) and "/plus/" in (p.get("url") or "")), "")
        out.append((dict(e, page=slug), plus))
    return out


def _title(t, guests):
    """The card title without a trailing guest tail ("| Matt Landman", "with ..."); the guest line carries it."""
    for sep in (" | ", ", with ", " with ", " ft. "):
        if sep in t:
            body, tail = t.rsplit(sep, 1)
            if body.strip() and any(g and g.lower() in tail.lower() for g in guests):
                return body.strip()
    return t


def ep_card(e, plus, first=True):
    guests = e.get("guests") or []
    guest = ", ".join(guests[:2]) + (" and more" if len(guests) > 2 else "")
    meta = ("New episode" if first else "Recent episode") + (" · " + e["duration"] if e.get("duration") else "")
    inner = lambda: (
        '<span class="ivlk-ep-pic"><img src="' + esc(iv_img(e.get("thumb") or "", 750)) + '" alt="" width="750" height="422"'
        + ("" if first else ' loading="lazy"') + ">"
        '<span class="ivlk-play">' + I_PLAY + "</span></span>"
        '<span class="ivlk-ep-text"><span class="ivlk-ep-meta">' + esc(meta) + "</span>"
        '<span class="ivlk-ep-title">' + esc(_title(plain(e.get("title") or ""), guests)) + "</span>"
        + ('<span class="ivlk-ep-guest">with ' + esc(guest) + "</span>" if guest else "") + "</span>"
    )
    free = '<a class="ivlk-ep ivlk-v" href="' + esc(url("/episodes/" + e["page"])) + '">' + inner() + "</a>"
    if not plus:
        return free.replace("ivlk-ep ivlk-v", "ivlk-ep")
    return free + '<a class="ivlk-ep ivlk-m" href="' + esc(url("/plus/" + plus)) + '">' + inner() + "</a>"


I_PREV = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>'
I_NEXT = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"></path></svg>'


def ep_slider(eps):
    """The newest episodes as one row that is swiped sideways (Chance, 2026-12-10). It is a plain
    sideways scroller that snaps to each card, so it works with a finger, a trackpad or the keyboard
    with no script at all; src/js/links.js adds the slow auto-advance, the dots and the arrows.
    One episode alone is just its card."""
    if len(eps) == 1:
        return ep_card(eps[0][0], eps[0][1])
    n = len(eps)
    slides = "".join('<div class="ivlk-slide" role="group" aria-label="Episode ' + str(i + 1) + " of " + str(n) + '">'
                     + ep_card(e, plus, first=(i == 0)) + "</div>" for i, (e, plus) in enumerate(eps))
    dots = "".join('<button type="button" class="ivlk-dot' + (" is-on" if i == 0 else "") + '" aria-label="Show episode '
                   + str(i + 1) + " of " + str(n) + '"><span></span></button>' for i in range(n))
    return ('<div class="ivlk-slider"><div class="ivlk-slides" tabindex="0">' + slides + "</div>"
            '<div class="ivlk-slider-nav">'
            '<button type="button" class="ivlk-sl-btn ivlk-sl-prev" aria-label="Previous episode">' + I_PREV + "</button>"
            '<div class="ivlk-dots">' + dots + "</div>"
            '<button type="button" class="ivlk-sl-btn ivlk-sl-next" aria-label="Next episode">' + I_NEXT + "</button>"
            "</div></div>")


AFTER_MIN = 20       # a premiere's card stays this long after the premiere ends
UNKNOWN_HOURS = 3    # ... or this long after its start when its length is not known
CENTRAL = ZoneInfo("America/Chicago")


def premieres_ahead(premieres):
    """The premieres to show: still to come, playing, or ended under AFTER_MIN ago (when the length is
    known; otherwise started under UNKNOWN_HOURS ago). Soonest first, two at most. Each comes with
    when (start), end (or None) and gone (when its card comes down)."""
    now = datetime.datetime.now(datetime.timezone.utc)
    out = []
    for p in premieres or []:
        try:
            at = datetime.datetime.fromisoformat((p.get("at") or "").replace("Z", "+00:00"))
            mins = int(p.get("minutes") or 0)
        except (TypeError, ValueError):
            continue
        end = at + datetime.timedelta(minutes=mins) if mins > 0 else None
        gone = end + datetime.timedelta(minutes=AFTER_MIN) if end else at + datetime.timedelta(hours=UNKNOWN_HOURS)
        if p.get("id") and p.get("url") and now < gone:
            out.append(dict(p, when=at, end=end, gone=gone))
    return sorted(out, key=lambda p: p["when"])[:2]


def _prem_title(t, guests):
    """YouTube titles end with the guest, the show or a subtitle ("... | Charlie Robinson of Macroaggressions",
    "... | Astro-Herbalism", "... | Origin of Santa Claus"): the card shows the tail on its own line,
    with "with" in front only when it starts with a guest's name."""
    t = plain(t or "").strip()
    if " | " not in t:
        return t, ""
    body, tail = (x.strip() for x in t.rsplit(" | ", 1))
    if not body:
        return t, ""
    guest = any(g and tail.lower().startswith(g.lower()) for g in guests)
    return body, ("with " + tail if guest else tail)


def central_when(at):
    """The start in Central time, as the page shows it before links.js puts it in the visitor's own zone."""
    c = at.astimezone(CENTRAL)
    return c.strftime("%a, %b ") + str(c.day) + " · " + c.strftime("%I:%M %p").lstrip("0") + " " + (c.tzname() or "CT")


I_YT = ('<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="' + ICON["youtube"] + '"></path></svg>')
I_BELL = ('<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
          'stroke-linejoin="round" aria-hidden="true"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path></svg>')


def premiere_card(p, guests=()):
    """One upcoming premiere: its thumbnail with a Premiere badge and the time left, the start time,
    the title and guest, and the way to get YouTube's reminder. The whole card opens the video."""
    title, sub = _prem_title(p.get("title"), guests)
    live = datetime.datetime.now(datetime.timezone.utc) >= p["when"]
    return ('<a class="ivlk-prem' + (" is-live" if live else "") + '" href="' + esc(p["url"]) + '" target="_blank" rel="noopener" '
            'data-at="' + esc(p["when"].strftime("%Y-%m-%dT%H:%M:%SZ")) + '"'
            + (' data-end="' + esc(p["end"].strftime("%Y-%m-%dT%H:%M:%SZ")) + '"' if p.get("end") else "")
            + ' data-gone="' + esc(p["gone"].strftime("%Y-%m-%dT%H:%M:%SZ")) + '">'
            '<span class="ivlk-prem-pic"><img src="' + esc(p.get("thumb") or "") + '" alt="" width="1280" height="720">'
            '<span class="ivlk-prem-badge"><span class="ivlk-prem-dot"></span>'
            '<span class="ivlk-prem-badge-t">' + ("Live now" if live else "Premiere") + "</span></span>"
            '<span class="ivlk-prem-left" hidden></span></span>'
            '<span class="ivlk-prem-text">'
            '<span class="ivlk-prem-when">' + ("Premiering now on YouTube" if live else esc(central_when(p["when"]))) + "</span>"
            '<span class="ivlk-prem-title">' + esc(title) + "</span>"
            + ('<span class="ivlk-prem-guest">' + esc(sub) + "</span>" if sub else "")
            + '<span class="ivlk-prem-cta">' + (I_YT if live else I_BELL)
            + '<span class="ivlk-prem-cta-t">' + ("Watch the premiere now" if live else "Get a reminder on YouTube") + "</span></span>"
            "</span></a>")


def row(href, icon, label, sub, cls="", who=""):
    return ('<a class="ivlk-btn' + (" " + cls if cls else "") + (" " + who if who else "") + '" href="' + esc(href) + '">'
            '<span class="ivlk-btn-i">' + icon + "</span>"
            '<span class="ivlk-btn-t"><span class="ivlk-btn-l">' + label + "</span>"
            '<span class="ivlk-btn-s">' + sub + "</span></span>" + I_ARROW + "</a>")


def tile(href, icon, label, sub):
    return ('<a class="ivlk-tile" href="' + esc(href) + '">' + icon
            + '<span class="ivlk-tile-l">' + label + '</span><span class="ivlk-tile-s">' + sub + "</span></a>")


def chip(label, key, href):
    return ('<a class="ivlk-chip" href="' + esc(href) + '" target="_blank" rel="noopener">'
            + brand(key, 20) + "<span>" + label + "</span></a>")


def follow(label, key, href):
    return ('<a class="ivlk-fol" href="' + esc(href) + '" target="_blank" rel="noopener">'
            '<span class="ivlk-fol-i">' + brand(key, 22) + "</span><span>" + label + "</span></a>")


def host_card():
    """Chance, and the way to book him. The whole photo shows, uncropped (Chance, 2026-12-09), with the
    words and the button over its lower edge. The whole card is the link."""
    return ('<a class="ivlk-host" href="' + esc(url("/biofield-tuning")) + '">'
            '<img class="ivlk-host-pic" src="' + esc(url("/assets/links-chance-600.webp")) + '" srcset="'
            + esc(url("/assets/links-chance-600.webp")) + " 600w, " + esc(url("/assets/links-chance-940.webp")) + ' 941w" '
            'sizes="(min-width:900px) 400px, 100vw" alt="Chance Garton holding a tuning fork" width="941" height="1672">'
            '<span class="ivlk-host-text"><span class="ivlk-eyebrow">Biofield Tuning over Zoom</span>'
            '<span class="ivlk-host-title">Book a session with Chance</span>'
            '<span class="ivlk-host-sub">Sound healing with tuning forks, from anywhere in the world.</span>'
            '<span class="ivlk-cta">See sessions and times' + I_ARROW + "</span></span></a>")


def build(index, plus_eps, premieres=()):
    title = "InnerVerse Links | Episodes, Sessions and Socials"
    desc = ("Every InnerVerse link in one place: the newest episode, Biofield Tuning sessions with Chance Garton, "
            "InnerVerse Plus+, the app, and where to watch, listen and follow.")
    canonical = LIVE_ORIGIN + "/links"
    eps = latest(index, plus_eps)
    guests = sorted({g for e in index for g in (e.get("guests") or []) if len(g) > 3}, key=len, reverse=True)
    prems = premieres_ahead(premieres)

    head_html = (
        '<header class="ivlk-head">'
        '<a class="ivlk-logo" href="' + esc(url("/")) + '" aria-label="InnerVerse home">' + RINGS
        + logo_block() + "</a>"
        "<h1>InnerVerse</h1>"
        '<p class="ivlk-by">Hosted by Chance Garton since 2015</p>'
        # Spotify leads (Chance, 2026-12-09): the newest episode card below already earns the YouTube view.
        '<a class="ivlk-spot" href="' + esc(SPOTIFY) + '" target="_blank" rel="noopener">' + brand("spotify", 24)
        + "<span>Follow the show on Spotify</span></a>"
        '<nav class="ivlk-fols" aria-label="Follow InnerVerse">' + "".join(follow(*x) for x in FOLLOW) + "</nav>"
        "</header>"
    )
    plus_rows = (
        row(url("/plus"), I_STAR, "Get the full episodes", "Join InnerVerse Plus+. Try it free for 7 days", "ivlk-btn-gold", "ivlk-v")
        + row(url("/plus"), I_STAR, "Your Plus+ episodes", "Every full episode, newest first", "ivlk-btn-gold", "ivlk-m")
    )
    tiles = (
        tile(APP, I_PHONE, "Get the app", "Episodes and music")
        + tile(url("/episodes"), I_SEARCH, "Find an episode", "By topic or guest")
        + tile(url("/reels"), I_REELS, "Short clips", "Quick moments")
    )
    body = (
        '<main class="ivlk">' + head_html
        # The next premiere leads (Chance, 2026-12-21): the promos for it say "link in bio".
        + ('<section class="ivlk-prems" aria-label="Coming up on YouTube">' + "".join(premiere_card(p, guests) for p in prems)
           + "</section>" if prems else "")
        + '<div class="ivlk-top">'
        + ('<section class="ivlk-top-ep" aria-label="Newest episodes">' + ep_slider(eps) + "</section>" if eps else "")
        + '<section class="ivlk-top-host" aria-label="Book a session">' + host_card() + "</section>"
        + '<section class="ivlk-more" aria-label="More from InnerVerse">' + plus_rows
        + '<div class="ivlk-tiles">' + tiles + "</div></section></div>"
        + '<section class="ivlk-sec"><h2 class="ivlk-h2"><span>Watch and listen</span></h2><div class="ivlk-chips">'
        + "".join(chip(*x) for x in WATCH) + "</div></section>"
        + '<footer class="ivlk-foot"><a href="' + esc(url("/")) + '">innerversepodcast.com</a>'
        '<span aria-hidden="true">·</span><a href="' + esc(url("/contact")) + '">Contact</a></footer>'
        "</main>"
    )
    ld = {"@context": "https://schema.org", "@type": "ProfilePage", "@id": canonical + "#page", "url": canonical,
          "name": title, "description": desc, "isPartOf": {"@id": LIVE_ORIGIN + "/#website"},
          "mainEntity": {"@id": LIVE_ORIGIN + "/#podcast"}}
    cls = "iv-links-page"
    # The site's link picture, not the bare logo: Facebook showed the square logo small and blurry (2026-12-20).
    h = head(title, desc, canonical, share_image(), "website", cls,
             extra='<script type="application/ld+json">' + json_ld(ld) + "</script>")
    return page(h, body, cls, scripts=("/assets/site.js", "/assets/links.js"))
