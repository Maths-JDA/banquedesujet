"""Applique les intitulés rédigés (tools/titles_batch_*.txt) aux exercices.

Chaque ligne des fichiers batch est : `id<TAB>Intitulé`.
Les doublons éventuels entre lots sont déambiguïsés automatiquement.
Usage : python tools/apply_curated_titles.py
"""

import json
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
EX_JSON = ROOT / "exercises.json"
EX_DATA_JS = ROOT / "exercises-data.js"
BATCHES = sorted((ROOT / "tools").glob("titles_batch_*.txt"))


def main():
    overrides = {}
    duplicates = []
    for batch in BATCHES:
        for line in batch.read_text(encoding="utf-8").splitlines():
            if "\t" not in line:
                continue
            ex_id, title = line.split("\t", 1)
            ex_id, title = ex_id.strip(), title.strip()
            if not ex_id or not title:
                continue
            if ex_id in overrides:
                duplicates.append(ex_id)
            overrides[ex_id] = title

    style_issues = []
    for ex_id, title in overrides.items():
        if " — " not in title or len(title) < 30 or len(title) > 80:
            style_issues.append((ex_id, "format/longueur", title))
        elif "exercice" in title.lower() or "…" in title or "..." in title:
            style_issues.append((ex_id, "mot interdit", title))

    exercises = json.loads(EX_JSON.read_text(encoding="utf-8"))
    missing = [ex["id"] for ex in exercises if ex["id"] not in overrides]
    unknown = [k for k in overrides if k not in {ex["id"] for ex in exercises}]

    if missing or unknown:
        print(f"ATTENTION : {len(missing)} id sans intitulé, {len(unknown)} id inconnus")
        for ex_id in missing[:10]:
            print("  manquant :", ex_id)
        for ex_id in unknown[:10]:
            print("  inconnu  :", ex_id)

    used = Counter()
    for ex in exercises:
        title = overrides.get(ex["id"], ex.get("title", ""))
        base = title
        if used[base]:
            center = ex.get("center") if ex.get("center") not in (None, "Sujet 0 / Année") else None
            context = f"{ex['year']}" + (f" · {center}" if center else "") + f" · ex. {ex['exerciseNumber']}"
            title = f"{base} — {context}"
            n = 2
            while used[title]:
                title = f"{base} — {context} ({n})"
                n += 1
        used[title] += 1
        ex["title"] = title

    EX_JSON.write_text(json.dumps(exercises, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    EX_DATA_JS.write_text(
        "window.EXERCISES_DATA = " + json.dumps(exercises, ensure_ascii=False, separators=(",", ":")) + ";",
        encoding="utf-8",
    )
    if style_issues:
        print(f"{len(style_issues)} intitulé(s) à revoir :")
        for ex_id, why, title in style_issues[:15]:
            print(f"  {why} : {ex_id} -> {title}")

    print(f"{len(overrides)} intitulés appliqués, {len(set(ex['title'] for ex in exercises))} titres uniques sur {len(exercises)}.")


if __name__ == "__main__":
    main()
