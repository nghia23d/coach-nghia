# chỉ dựng lại giày tất trong do_<gioi>.npz, giữ nguyên quần áo
import re,sys; from may import *
for sx in ('nam','nu'):
    O={k:v for k,v in np.load(S+f'bl/do_{sx}.npz').items() if not re.fullmatch(r'g\d+[VTv]|ng',k)}; B=Than(sx); k=0
    for ben in 'LR':
        for V,T,v in giay(B,ben): O[f'g{k}V'],O[f'g{k}T'],O[f'g{k}v']=V,T,v; k+=1
    O['ng']=k; np.savez(S+f'bl/do_{sx}.npz',**O); print(sx,'giày',k,'mảnh',sum(len(O[f'g{i}V']) for i in range(k)),'đỉnh')
