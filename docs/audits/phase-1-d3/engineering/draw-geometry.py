#!/usr/bin/env python3
"""Deterministic, equal-scale engineering plot from frozen fixture values. No product API."""
import json
from pathlib import Path
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib.patches import Rectangle, Polygon

HERE=Path(__file__).resolve().parent
inp=json.loads((HERE/'fixtures/TP08-opening.hkstruct.json').read_text())['inputs']
e=json.loads((HERE/'expected.json').read_text())['cases']['TP08-opening']
d=e['dTopAvgMm']; half=inp['colWidthXmm']/2+1.5*d
xnear=inp['openingOffsetXmm']-inp['openingWidthXmm']/2
yhalf=inp['openingWidthYmm']/2; yhit=half*yhalf/xnear
fig,axs=plt.subplots(1,2,figsize=(13,6.4),layout='constrained')
a=axs[0]
a.add_patch(Rectangle((-half,-half),2*half,2*half,fill=False,edgecolor='#334155',lw=2,label='Gross 1.5d perimeter'))
a.add_patch(Rectangle((-600,-600),1200,1200,facecolor='#94a3b8',edgecolor='#334155',alpha=.7,label='Lower column'))
a.add_patch(Polygon([(0,0),(half,-yhit),(half,yhit)],facecolor='#f97316',alpha=.12))
a.add_patch(Rectangle((xnear,-yhalf),800,800,facecolor='white',edgecolor='#e11d48',lw=2,label='Opening 800 x 800'))
for s in [-1,1]: a.plot([0,half],[0,s*yhit],color='#ea580c',lw=1.7)
a.plot([half,half],[-yhit,yhit],color='#dc2626',lw=5,label='Ineffective length')
a.plot(0,0,'ko');a.annotate('O (0,0)',(0,0),xytext=(-900,850),arrowprops={'arrowstyle':'->'})
a.annotate('',xy=(1800,-1150),xytext=(600,-1150),arrowprops={'arrowstyle':'<->','color':'#334155'})
a.text(1200,-1450,'edge clear = 1200 mm',ha='center',fontsize=9)
a.text(2100,650,'(2200, 0)',ha='center',fontsize=9)
a.text(half-100,1700,'Delta u = 1651.333333 mm',ha='right',fontsize=9)
a.set(xlim=(-4500,4500),ylim=(-4500,4500),title='TP08: centroid rays to opening near corners',xlabel='X from lower-column centroid (mm)',ylabel='Y from lower-column centroid (mm)')
a.legend(loc='lower left',fontsize=8)
# TP04: coordinates are global panel coordinates, not TP08 centroid coordinates.
b=axs[1];expand=1.5*d
b.add_patch(Rectangle((0,0),8400,8400,fill=False,edgecolor='#334155',lw=2))
b.add_patch(Rectangle((0,0),1200,1200,facecolor='#94a3b8',edgecolor='#334155',label='Lower footprint'))
b.add_patch(Rectangle((3750,3750),900,900,facecolor='#fca5a5',edgecolor='#be123c',label='Upper footprint'))
b.add_patch(Rectangle((0,0),1200+expand,1200+expand,fill=False,edgecolor='#0284c7',lw=2,label='Lower 1.5d zone'))
b.add_patch(Rectangle((3750-expand,3750-expand),900+2*expand,900+2*expand,fill=False,edgecolor='#ea580c',ls='--',lw=2,label='Upper 1.5d zone'))
b.add_patch(Rectangle((3750,3750),1200+expand-3750,1200+expand-3750,facecolor='#dc2626',alpha=.6))
b.annotate('positive overlap\n[3750,4315.5] squared',(4000,4000),xytext=(4700,2500),fontsize=9,arrowprops={'arrowstyle':'->'})
b.set(xlim=(-400,8800),ylim=(-400,8800),title='TP04: overlapping loaded regions, NOT ASSESSED',xlabel='Global panel X (mm)',ylabel='Global panel Y (mm)')
b.legend(loc='upper right',fontsize=8)
for ax in axs:
    ax.set_aspect('equal');ax.grid(alpha=.16);ax.tick_params(labelsize=8)
fig.suptitle('D3 synthetic geometry / draft only / 0 of 3 human signoffs',fontsize=13)
fig.savefig(HERE/'TP08-TP04-geometry.svg')
print('TP08-TP04-geometry.svg: deterministic coordinate plot created')
