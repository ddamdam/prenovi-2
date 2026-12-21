from assets import collect, get, base, photos, run, Image, Path, json

target = Path("app/content.json")
entries = json.loads(target.read_text(encoding="utf-8"))
works = json.loads(Path("source/links.json").read_text())[1]
all_photos = {}
for i, slug in enumerate(works):
    page = get(slug.replace("/", "~"))
    cover = get("realizacje" if i < 6 else "realizacje_page_2").find("a", href=base + slug + "/")
    urls = list(dict.fromkeys([cover.img["src"]] + photos(page)))
    collect("work" + str(i), urls)
    labels = {a.img["src"]:next(a.stripped_strings, "") for a in page.select("a.realization-gallery-item")}
    order = list(range(len(urls)))
    if slug == "realizacja/warszawa_prenovi-master-160" and len(order) == 9:
        # Separate the two crops of the main exterior and lead with the finished interior.
        order = [0,8,2,3,4,5,6,7,1]
    all_photos[slug] = [(f"work{i}-{j}", labels.get(urls[j],"")) for j in order]
run()
for slug, images in all_photos.items():
    entries[slug]["images"] = [key for key, label in images]
    entries[slug]["photographs"] = []
    for key,label in images:
        with Image.open("public/" + key + ".webp") as im:
            entries[slug]["photographs"].append(dict(width=im.width, height=im.height, label=label.replace("Aranżacja wnętrza domy", "Aranżacja wnętrza domu")))
target.write_text(json.dumps(entries, ensure_ascii=False, indent=2), encoding="utf-8")
print("Galleries",len(works),"images",sum(map(len,all_photos.values())))
