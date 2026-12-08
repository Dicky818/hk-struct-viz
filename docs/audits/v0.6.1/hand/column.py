import math
# Fixed audit: envelope (no favourable credit) vs confirmed top section S1.
D=600;r=D/2;rs=r-40-10-25/2
alpha=math.asin(2*rs/(math.pi*r));d=r*(1+math.sin(alpha))
bvd=r*r*(math.pi/2+alpha+math.sin(alpha)*math.cos(alpha));bv=bvd/d
Ag=math.pi*r*r;Asc=12*math.pi*25**2/4;As=Asc/2
rho=min(3,100*As/bvd);vr=.4*(60/40)**(2/3)
Asv=2*math.pi*10**2/4;sv=200;minimum=vr*bv*sv/(.87*500)
kd=max(1 if Asv>=minimum else .67,(400/d)**.25)
vc=.79/1.25*rho**(1/3)*kd*(60/25)**(1/3)
v=700000/bvd;q=min(1,700*600/(300*1000));delta=.6*800000/Ag*q
oldvc=.79/1.25*max(.15,rho)**(1/3)*max(.67,(400/d)**.25)*(40/25)**(1/3)
for name,value in [('r',r),('rs',rs),('alpha',alpha),('d',d),('bvd',bvd),('bv',bv),('Ag',Ag),('Asc',Asc),('As',As),('rho',rho),('vr',vr),('Asv',Asv),('sv',sv),('minimum',minimum),('kd',kd),('vc',vc),('v',v),('q',q),('delta',delta),('oldvc',oldvc),('oldcorrected',oldvc+delta),('verifiedcorrected',vc+delta),('envelopeReq',max(minimum,2*r*sv*max(0,v-vc)/435)),('verifiedReq',max(minimum,2*r*sv*max(0,v-vc-delta)/435)),('vmax',min(.8*math.sqrt(60),7)),('spacing075d',.75*d)]:
 print(f'{name}: {value:.12f}')
print('legacy_AsvReq_at_100:', 2*r*100*max(0,v-oldvc-delta)/435)
print('Nuz:',(.45*60*(Ag-Asc)+.87*500*Asc)/1000)
print('rho_gross_percent:',100*Asc/Ag)
print('axial_ratio:',800000/(Ag*60))
print('Envelope has no compression credit; same-section verified aligned actions have q=1.')
