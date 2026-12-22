#!/usr/bin/env python3
"""Symbolic check of data/figure.json (SymPy), beside the 1e-12 recomputation in tools/validate.mjs.

    pip install sympy
    python3 tools/check-exact.py

In exact arithmetic (square roots, no decimals): every piece and length is the distance between its points, in both
units; every golden cut's point lies on its segment and long ÷ short is Φ; every aspect's measures agree in all the
forms written, and its ratios are the powers of Φ they claim; the ruler's steps end on its marks.
"""
import json
import re
import sys
from pathlib import Path

import sympy as sp

SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹'
PHI = (1 + sp.sqrt(5)) / 2


def exact(text):
    """Exact text of the data ("√2 φ²", "φ √(1 + φ²)", "√5 − 2") as a SymPy number."""
    t = str(text).replace('−', '-').replace('×', '*').replace('÷', '/')
    t = re.sub('[⁰¹²³⁴⁵⁶⁷⁸⁹]+', lambda m: '**' + ''.join(str(SUP.index(c)) for c in m.group()), t)
    t = t.replace('Φ', '((1+sqrt(5))/2)').replace('φ', '((sqrt(5)-1)/2)')
    t = re.sub(r'√(\d+)', r'sqrt(\1)', t).replace('√(', 'sqrt(')
    t = re.sub(r'(\d|\))\s*(sqrt|\()', r'\1*\2', t)
    return sp.sympify(t, rational=True)


def zero(e):
    e = sp.radsimp(sp.expand(e))
    return e == 0 or sp.simplify(e) == 0 or sp.minimal_polynomial(e, sp.Symbol('x')) == sp.Symbol('x')


data = json.loads((Path(__file__).resolve().parent.parent / 'data' / 'figure.json').read_text())
problems = []


def check(ok, text):
    if not ok:
        problems.append(text)


def value(text, where):
    forms = [exact(t) for t in text.split(' = ')]
    check(all(zero(f - forms[0]) for f in forms), f'{where}: the forms in "{text}" are not equal.')
    return forms[0]


pts = {p['id']: tuple(exact(t) for t in p['exact']) for p in data['points']}
segs = {q['id']: q for q in data['pieces'] + data['lengths']}
for q in segs.values():
    (ax, ay), (bx, by) = pts[q['id'][0]], pts[q['id'][1]]
    c = value(q['lengthCoordinates']['exact'], q['id'])
    check(zero(c ** 2 - (ax - bx) ** 2 - (ay - by) ** 2), f'{q["id"]}: not the distance between its points.')
    check(zero(2 * value(q['lengthSquares']['exact'], q['id']) - c), f'{q["id"]}: grid squares are not half the coordinates.')

for ct in data['cuts']:
    part = [value((segs[ct[k]]['lengthSquares'] if ct[k] in segs else ct[k + 'Value'])['exact'], ct['id']) for k in ('long', 'short')]
    check(zero(part[0] - PHI * part[1]), f'cut "{ct["id"]}": long ÷ short is not Φ.')
    if 'shapes' not in ct:
        (ax, ay), (mx, my), (bx, by) = (pts[k] for k in (ct['segment'][0], ct['point'], ct['segment'][1]))
        check(zero((bx - ax) * (my - ay) - (by - ay) * (mx - ax)), f'cut "{ct["id"]}": the point is off its segment.')
        check(sp.N((mx - ax) * (bx - mx) + (my - ay) * (by - my)) > 0, f'cut "{ct["id"]}": the point is not between the ends.')

ratios = 0
for sh in data['sheet3']['shapes']:
    m = {n: value(q['exact'], f'{sh["id"]}, {n}') for n, q in sh['measures'].items()}
    for r in sh['ratios']:
        if 'equals' in r:
            ratios += 1
            top = sum(m[n] for n in r['num']) * exact(r.get('times', '1'))
            check(zero(top - exact(r['equals']) * sum(m[n] for n in r['den'])), f'{sh["id"]}: {r["label"]} is not {r["equals"]}.')

at, marks = sp.Integer(-3), [exact(t) for t in data['ruler']['exact']]
for s in data['ruler']['steps']:
    at += 2 * exact(s['label'])
    check(any(zero(at - k) for k in marks), f'the ruler step {s["label"]} does not end on a mark.')

if problems:
    print('\n'.join(problems))
    sys.exit(1)
print(f'{len(segs)} lengths, {len(data["cuts"])} golden cuts and {ratios} aspect ratios checked in exact arithmetic.')
