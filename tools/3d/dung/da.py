# màu da từng đỉnh (sRGB 0..1): tông da + má, mũi, tai, môi, khớp ngón/khuỷu/gối hồng hơn; tóc hai bên nam cạo mờ dần
import numpy as np, sys; from vong import Z
DA={'nam':(.835,.605,.470),'nu':(.890,.680,.560)}
def ti_le(F,S,ma,n): # phần mặt kề thuộc nhóm ma, từng đỉnh
    a=np.zeros(n); b=np.zeros(n); q=np.isin(S,ma)
    for k in range(F.shape[1]):
        i=F[:,k]; g=i>=0; np.add.at(a,i[g],q[g]); np.add.at(b,i[g],1)
    return a/np.maximum(b,1)
def mau_da(g,sx):
    V=g['V']; n=len(V); nb=g['nb']; C=np.tile(np.array(DA[sx]),(n,1)); e=g['mat'][0].mean(0); d=2*abs(e[0]); x,y,z=((V-[0,e[1],e[2]])/d).T; ax=np.abs(x); G=lambda *q:np.exp(-sum((a/b)**2 for a,b in q)); dau=np.arange(n)>=nb; truoc=1/(1+np.exp((y-.05)/.08)); nam=sx=='nam'
    def pha(w,m): C[:]=C*(1-w[:,None])+C*np.array(m)*w[:,None]
    pha((.22 if nam else .75)*G((ax-.60,.30),(z+.56,.24))*truoc*dau,(1.05,.80,.76))        # má
    pha(.55*G((x,.20),(z+.44,.17))*truoc*dau,(1.03,.80,.76))                                 # đầu mũi
    pha(.60*np.clip((ax-1.0)/.12,0,1)*(z<.6)*(z>-.95)*dau,(1.02,.80,.76))                    # tai
    pha(.35*G((ax-.5,.34),(z+.02,.22))*truoc*dau,(.93,.80,.78))                              # hốc mắt sâu hơn
    X,L,T,B=(([0,.15,.3,.42,.50],[-1.065,-1.05,-1.01,-.965,-.945],[-.935,-.94,-.955,-.955,-.945],[-1.205,-1.185,-1.11,-1.0,-.945]) if nam else ([0,.15,.3,.40,.44],[-.90,-.90,-.86,-.81,-.79],[-.705,-.735,-.765,-.785,-.79],[-1.07,-1.04,-.96,-.85,-.79])) # khe môi, mép trên, mép dưới đo trên lưới (x_moi.py)
    st=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1)); l,t,o=(np.interp(ax,X,q) for q in(L,T,B)); t,o=l+(t-l)*.86,l+(o-l)*(.80 if nam else .84); trongmoi=dau*(ax<X[-1])*(y<-.15)
    if nam: pha(.42*st(-.62,-.86,z)*st(1.18,.80,ax)*st(.55,.15,y)*(1-.9*G((x,.52),(z+1.06,.13))*(y<-.1)),(.76,.80,.86)) # chân râu mờ quanh miệng, cằm, hàm
    pha(st(-.03,.03,t-z)*st(-.03,.03,z-o)*trongmoi*(.45 if nam else .85),(.93,.72,.70) if nam else (.95,.66,.67)); pha(np.exp(-((z-l)/.022)**2)*trongmoi*.6,(.62,.42,.42)) # môi, khe môi
    return C
