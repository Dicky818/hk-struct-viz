import math, json
# Independent arithmetic; no solver imports. Fixed simple UDL beam, mm/kN/m.
b,h,c,phi_l,phi_t,phi_c,L,fcu,fy,fyv=300,659,35,8,32,16,4,60,500,500
d=h-c-phi_l-phi_t/2
dp=c+phi_l+phi_c/2
A=b*h/1e6
sw=24.5*A
G=80+sw
w=1.4*G+1.6*40
R=w*L/2
M=w*L**2/8
K=M*1e6/(b*d*d*fcu)
kp=.120
z=min(d*(.5+math.sqrt(.25-K/.9)),.95*d)
x=(d-z)/.40
As=M*1e6/(.87*fy*z)
alpha=max(40*fcu**(2/3)/fy,1)
Asmin=.0013*alpha*b*h
n=max(2,math.ceil(max(As,Asmin)/(math.pi*phi_t**2/4)))
Asp=n*math.pi*phi_t**2/4
V=R-w*d/1000
v=V*1e3/(b*d)
rho=min(max(100*Asp/(b*d),.15),3)
size=max((400/d)**.25,1)
vr=.4*(min(fcu,80)/40)**(2/3)
base=.79/1.25*rho**(1/3)*size
vc_old=base*(40/25)**(1/3)
vc=base*(60/25)**(1/3)
ratio_old=b*(v-vc_old)/(.87*fyv)
ratio=b*(v-vc)/(.87*fyv)
a_link=2*math.pi*phi_l**2/4
spacing_old=max(75,math.floor(min(a_link/ratio_old,.75*d,300)/25)*25)
spacing=math.floor(min(a_link/ratio,.75*d,300)/25)*25
assert spacing >= 75 and a_link / spacing >= ratio  # feasible in this fixed example
e=dict(A_m2=A,selfWeight_kNm=sw,Gk=G,wd_kNm=w,reaction_kN=R,M_kNm=M,d_mm=d,d_prime_mm=dp,K=K,K_prime=kp,z_mm=z,x_mm=x,As_req_mm2=As,As_min_mm2=Asmin,barCount=n,As_prov_mm2=Asp,V_crit_kN=V,v_MPa=v,rho=rho,sizeFactor=size,vc_before=vc_old,vc_MPa=vc,vr_MPa=vr,v_max_MPa=min(.8*math.sqrt(fcu),7),Asv_before=ratio_old,Asv_over_sv=ratio,spacing_before=spacing_old,sv_mm=spacing,raw_spacing=a_link/ratio,provided_ratio=a_link/spacing)
print(json.dumps(e,indent=2))
