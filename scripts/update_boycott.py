"""
UPDATE THE "STOP THE GENOCIDE" LIST — run when Tech for Palestine's
dataset changes (check its GitHub page now and then).

    python3 scripts/update_boycott.py            # downloads the dataset with git
    python3 scripts/update_boycott.py --from DIR # or uses a copy already on disk

Reads Tech for Palestine's open dataset
(github.com/TechForPalestine/boycott-israeli-consumer-goods-dataset),
keeps every company and brand it marks "avoid", groups brands that share
an owner or the same reason, and rewrites the list in
stop-the-genocide/index.html (between the "BOYCOTT LIST" markers) plus the
counts. Needs PyYAML (pip install pyyaml) and, without --from, git.
Not published on the site (scripts/ is in .assetsignore).

WHAT AN ENTRY SHOWS (MAS, 12 Oct 2026): the company and brand names, the
dataset's reason tags under "Why it's listed:" (since 6 Nov 2026; before,
"Listed by Tech for Palestine for:"), and the source links it cites. The
dataset's own paragraphs are NOT copied: they tell readers what to do
("don't buy…", "don't work for…"), which the site never does, and they
are the dataset's own wording, which has no licence. The page names and
links the dataset once, in its Sources part, for its full wording. Keep
it that way when changing this script.
"""
import glob, html, os, re, subprocess, sys, tempfile, collections
from urllib.parse import urlparse
import yaml

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
REPO = 'https://github.com/TechForPalestine/boycott-israeli-consumer-goods-dataset'
REASON_WORDS = {
    'operations_in_israel': 'Operations or investment in Israel',
    'operations_in_settlements': 'Operations in settlements in occupied territory',
    'executive_supports_israel': "An executive's support for Israel",
    'hiring_discrimination': 'Hiring discrimination',
}

def get_dataset(local):
    if local:
        return local
    d = tempfile.mkdtemp()
    subprocess.run(['git', 'clone', '-q', '--depth', '1', REPO, d], check=True)
    return d

def source_urls(md):
    """Dataset text -> the source URLs in its footnotes. Only the links are
    used: the text itself is never copied onto the page (see the top)."""
    return re.findall(r'^\[\^\d+\]:\s*(\S+)', md or '', flags=re.M)

def source_links(urls):
    seen, links = set(), []
    for u in urls:
        if u in seen:
            continue
        seen.add(u)
        host = urlparse(u).netloc.replace('www.', '') or u
        links.append(f'<a href="{html.escape(u)}" rel="nofollow">{html.escape(host)}</a>')
    return links

def build(d):
    companies = {os.path.basename(f)[:-5]: yaml.safe_load(open(f, encoding='utf-8'))
                 for f in sorted(glob.glob(os.path.join(d, 'data/companies/*.yaml')))}
    brands = [yaml.safe_load(open(f, encoding='utf-8')) for f in sorted(glob.glob(os.path.join(d, 'data/brands/*.yaml')))]
    avoid = [b for b in brands if b and b.get('status') == 'avoid']
    groups = collections.OrderedDict()

    def group(key, title):
        if key not in groups:
            groups[key] = {'title': title, 'text': None, 'brands': [], 'reasons': set()}
        return groups[key]

    for cid, c in companies.items():
        if c and c.get('status') == 'avoid':
            g = group('co:' + cid, c['name'])
            g['text'] = c.get('description')

    for b in avoid:
        owners = [s.get('id') for s in (b.get('stakeholders') or []) if s.get('type') == 'owner']
        desc = b.get('description') or ''
        first, _, rest = desc.partition('\n\n')
        owned_by = re.match(r'\*\*(.+?)\*\* is owned by \*\*(.+?)\*\*', first)
        if owners and ('co:' + owners[0]) in groups:
            g = groups['co:' + owners[0]]
            if not g['text']:
                g['text'] = rest if owned_by else desc
        elif owned_by:
            parent = owned_by.group(2).strip().rstrip('.')
            g = group('txt:' + rest.strip()[:300], parent)
            g['text'] = g['text'] or rest
        else:
            g = group('txt:' + desc.strip()[:300], b['name'])
            g['text'] = g['text'] or desc
        if b['name'] != g['title']:
            g['brands'].append(b['name'])
        g['reasons'].update(b.get('reasons') or [])

    # groups that share a title (same parent, different texts) become one
    merged = collections.OrderedDict()
    for g in groups.values():
        key = g['title'].lower()
        if key in merged:
            m = merged[key]
            m['brands'] += g['brands']
            m['reasons'] |= g['reasons']
            if g['text'] and g['text'] not in m['texts']:
                m['texts'].append(g['text'])
        else:
            merged[key] = {'title': g['title'], 'brands': list(g['brands']), 'reasons': set(g['reasons']),
                           'texts': [g['text']] if g['text'] else []}
    entries = sorted(merged.values(), key=lambda e: e['title'].lower())
    return entries, len(companies), len(avoid)

def keep_names(entries, page):
    """A group of brands with no owner is called after one of its brands. The
    page keeps the name it already has, so the list only changes when the
    dataset does."""
    on_page = {}
    for name, body in re.findall(r'<span class="boycott-name">(.*?)</span>(.*?)</details>', page, flags=re.S):
        listed = re.search(r'Brands listed:</strong> (.*?)</p>', body)
        on_page[tuple(sorted(html.unescape(name + (', ' + listed.group(1) if listed else '')).split(', ')))] = html.unescape(name)
    for e in entries:
        everyone = set(e['brands']) | {e['title']}
        name = on_page.get(tuple(sorted(', '.join(everyone).split(', '))))
        if name in everyone:
            e['title'], e['brands'] = name, sorted(everyone - {name}, key=str.lower)
    return sorted(entries, key=lambda e: e['title'].lower())

def render(entries):
    out = []
    for e in entries:
        brands = sorted(set(e['brands']), key=str.lower)
        names = ' '.join([e['title']] + brands).lower()
        urls = []
        for t in e['texts']:
            urls += source_urls(t)
        count = f'<span class="boycott-count">{len(brands)} brand{"s" if len(brands) != 1 else ""}</span>' if brands else ''
        tags = ''.join(f'<span class="boycott-reason">{REASON_WORDS.get(r, r)}</span>' for r in sorted(e['reasons']))
        by = ('<p class="boycott-why">Why it\'s listed:</p>'
              f'<p class="boycott-reasons">{tags}</p>' if tags else
              '<p class="boycott-why">No reason given in the list.</p>')
        brand_line = (f'<p class="boycott-brands"><strong>Brands listed:</strong> {html.escape(", ".join(brands))}</p>' if brands else '')
        links = source_links(urls)
        src = (f'<p class="source-note">Sources: {", ".join(links)}</p>' if links else
               '<p class="source-note">No sources given in the list.</p>')
        out.append(f'          <details class="boycott-entry" data-names="{html.escape(names)}">'
                   f'<summary><span class="boycott-name">{html.escape(e["title"])}</span>{count}</summary>'
                   f'<div class="boycott-body">{by}{brand_line}{src}</div></details>')
    return out

def write(rows, n_entries, n_companies, n_brands):
    p = os.path.join(ROOT, 'stop-the-genocide', 'index.html')
    s = open(p, encoding='utf-8').read()
    s, n = re.subn(r'(<!-- BOYCOTT LIST START -->).*?([ \t]*<!-- BOYCOTT LIST END -->)',
                   lambda m: m.group(1) + '\n' + '\n'.join(rows) + '\n' + m.group(2), s, flags=re.S)
    if n != 1:
        sys.exit('Stopped: could not find the BOYCOTT LIST markers.')
    s = re.sub(r'<span class="num" data-boycott-entries>\d+</span>', f'<span class="num" data-boycott-entries>{n_entries}</span>', s)
    s = re.sub(r'<span class="num" data-boycott-brands>\d+</span>', f'<span class="num" data-boycott-brands>{n_brands}</span>', s)
    s = re.sub(r'<span class="num" data-boycott-companies>\d+</span>', f'<span class="num" data-boycott-companies>{n_companies}</span>', s)
    open(p, 'w', encoding='utf-8').write(s)
    print(f'Done: {n_entries} entries ({n_companies} companies, {n_brands} brands marked "avoid").')

if __name__ == '__main__':
    local = sys.argv[2] if len(sys.argv) > 2 and sys.argv[1] == '--from' else None
    entries, n_co, n_br = build(get_dataset(local))
    page = open(os.path.join(ROOT, 'stop-the-genocide', 'index.html'), encoding='utf-8').read()
    write(render(keep_names(entries, page)), len(entries), n_co, n_br)
