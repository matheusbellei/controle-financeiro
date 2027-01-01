"""Gera os ícones do app instalável (PWA), em grafite e branco, como o da agenda: combinam com qualquer tema.
Uso: python3 ferramentas/gerar-icones.py  (cria icone-*.png na raiz do projeto)
Ao mudar o desenho, mude também o nome do arquivo: o Chrome só troca o ícone já instalado quando o endereço dele muda."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

FUNDO, MOEDA, ARO, LETRA = '#3A3D45', '#F4F4F2', '#B9BDC6', '#24262B'
FONTE_MOEDA = '/usr/share/fonts/opentype/inter/InterDisplay-ExtraBold.otf'
FONTE = '/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf'
RAIZ = Path(__file__).resolve().parents[1]

def desenhar(tamanho, cantos_redondos, area_util=0.62):
    escala = 4  # desenha grande e reduz, para bordas suaves
    t = tamanho * escala
    img = Image.new('RGBA', (t, t), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    if cantos_redondos:
        d.rounded_rectangle([0, 0, t - 1, t - 1], radius=int(t * 0.22), fill=FUNDO)
    else:
        d.rectangle([0, 0, t, t], fill=FUNDO)
    # moeda com "R$" no centro
    r = t * area_util / 2
    c = t / 2
    d.ellipse([c - r, c - r, c + r, c + r], fill=ARO)
    d.ellipse([c - r * 0.87, c - r * 0.87, c + r * 0.87, c + r * 0.87], fill=MOEDA)
    fonte = ImageFont.truetype(FONTE_MOEDA, int(r * 0.92))
    e, a, d_, b = d.textbbox((0, 0), 'R$', font=fonte)  # centraliza pelo desenho das letras, não pela linha
    d.text((c - (e + d_) / 2, c - (a + b) / 2), 'R$', font=fonte, fill=LETRA)
    return img.resize((tamanho, tamanho), Image.LANCZOS)

def desenhar_badge(tamanho=96):
    # Ícone pequeno da barra de status do Android: só a forma, branca, em fundo transparente
    # (o Android pinta a cor sozinho; ícone colorido vira um quadrado branco).
    escala = 4
    t = tamanho * escala
    img = Image.new('RGBA', (t, t), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    fonte = ImageFont.truetype(FONTE, int(t * 0.62))
    d.text((t / 2, t / 2), 'R$', font=fonte, fill='white', anchor='mm')
    return img.resize((tamanho, tamanho), Image.LANCZOS)

if __name__ == '__main__':
    desenhar(192, True).save(RAIZ / 'icone-neutro-192.png')
    desenhar(512, True).save(RAIZ / 'icone-neutro-512.png')
    # maskable: fundo até a borda e desenho dentro da área segura (o sistema recorta o formato)
    desenhar(512, False, area_util=0.5).save(RAIZ / 'icone-neutro-maskable-512.png')
    desenhar(180, False).save(RAIZ / 'icone-neutro-180.png')  # iPhone arredonda sozinho
    desenhar_badge().save(RAIZ / 'icone-notificacao.png')
    print('ícones gerados')
