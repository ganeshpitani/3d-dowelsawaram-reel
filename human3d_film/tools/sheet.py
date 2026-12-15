import sys, subprocess, glob
# usage: sheet.py out.png cols f1.png f2.png ...
out, cols, files = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
n = len(files); rows = (n + cols - 1) // cols
inputs = []; 
for f in files: inputs += ['-i', f]
fc = ''.join(f'[{i}]scale=270:480[s{i}];' for i in range(n))
for i in range(n, rows*cols): fc += f'color=black:270x480:d=1[s{i}];'
for r in range(rows): fc += ''.join(f'[s{r*cols+c}]' for c in range(cols)) + f'hstack={cols}[r{r}];'
fc += ''.join(f'[r{r}]' for r in range(rows)) + (f'vstack={rows}' if rows > 1 else 'null')
subprocess.run(['ffmpeg','-y','-loglevel','error',*inputs,'-filter_complex',fc,'-frames:v','1',out],check=True)
