from pathlib import Path
import json
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from matplotlib import font_manager
from matplotlib.patches import Rectangle
r=Path(__file__).resolve().parent
exp=json.loads((r/'expected.json').read_text())['LC-B'];act=json.loads((r/'actual.json').read_text())['AB']; font='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
if Path(font).exists(): font_manager.fontManager.addfont(font);plt.rcParams['font.family']=font_manager.FontProperties(fname=font).get_name()
plt.rcParams.update({'font.size':10,'axes.unicode_minus':False});fig,(ax,bx)=plt.subplots(1,2,figsize=(9.8,3.45),dpi=155,gridspec_kw={'width_ratios':[1.16,1]},constrained_layout=True)
ax.set_title('LC-B：同一上柱的作用力與反力',loc='left',fontsize=13);ax.plot([0,6],[0,0],lw=7,color='#34465b',solid_capstyle='butt');ax.scatter([0,6],[-.09,-.09],marker='^',c='#34465b',s=80);ax.plot([3,3],[.08,.56],lw=8,color='#607e92');ax.annotate('',xy=(3,.62),xytext=(3,1.62),arrowprops=dict(arrowstyle='-|>',lw=2.2,color='#bb442d'));ax.text(3,1.65,f"{exp['P_kN']:,.0f} kN",ha='center',color='#942f20');
for x in (0,6):
 ax.annotate('',xy=(x,-.22),xytext=(x,-.95),arrowprops=dict(arrowstyle='-|>',lw=2,color='#187a73'));ax.text(x,-1.03,f"{exp['R_L_kN']:,.0f} kN",ha='center',va='top',color='#10524f')
ax.annotate('',xy=(0,-1.54),xytext=(6,-1.54),arrowprops=dict(arrowstyle='<->',color='#607080'));ax.text(3,-1.49,'6.00 m',ha='center',va='bottom');ax.set_xlim(-.8,6.8);ax.set_ylim(-1.75,2.05);ax.axis('off');
bx.set_title('上柱應力 / Upper bearing stress',loc='left',fontsize=13); yy=[1,.37]; vals=[act['topBearingMPa'],exp['stress_MPa']];bx.barh(yy,vals,color=['#738591','#ae442e'],height=.3,zorder=2);bx.set_yticks(yy,['App','LC-B 手算']); bx.axvline(exp['CCC_limit_MPa'],color='#304955',ls='--',lw=1.4);bx.text(22.9,1.45,'CCC 22.50',ha='left',va='top',fontsize=9,color='#304955');
for y,v in zip(yy,vals): bx.text(v+.35,y,f'{v:.2f}',va='center',fontsize=10)
bx.set_xlim(0,31.5);bx.set_ylim(0,1.55);bx.set_xlabel('MPa  (N/mm²)');bx.grid(axis='x',alpha=.2);bx.spines[['top','right','left']].set_visible(False);bx.tick_params(axis='y',length=0);fig.savefig(r/'TB-ENV-load-path.png',bbox_inches='tight');
