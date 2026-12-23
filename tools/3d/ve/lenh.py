# In lệnh cho Codex vẽ các dáng: python3 lenh.py <mã,mã…> [câu dặn thêm]     mã: nam-gay, nu-gia-sau… (đuôi -sau: nhìn từ sau lưng, -ben: nhìn ngang, quay mặt sang trái, -cheo: chếch ba phần tư sang trái). Hai góc quay sang phải là ảnh lật ngang của hai góc này (khop.py tự lật), không phải vẽ.
# Mỗi hình có: khung xám .cache/k/x-<mã>.jpg (dáng, thế đứng, góc máy) và ảnh đã duyệt làm mẫu (mặt, tóc, da, đồ, ánh sáng). Vẽ người mẫu gốc (GOC) trước: mặt trước, rồi ba góc kia; các dáng khác lấy đó làm mẫu.
import sys,os
D=os.path.dirname(os.path.abspath(__file__))+'/.cache'; ids=sys.argv[1].split(','); them=sys.argv[2] if len(sys.argv)>2 else ''
GOC={'nam':'nam-vshape','nu':'nu-candoi'}
DANG={
'nam-gay':'a very slim, lean build: narrow shoulders, thin arms, thin legs, flat stomach, a light hint of collarbones; healthy, not sick',
'nam-skinnyfat':"a 'skinny fat' build: slim arms, slim shoulders and slim legs, a soft untrained chest and a soft, slightly round lower belly that rests gently on the waistband; no visible abs and no muscle definition at all",
'nam-candoi':'an average healthy build: slim, naturally fit, softly suggested chest and stomach muscles',
'nam-vshape':'an athletic V-shape: broad round shoulders, wide back, full chest, narrow waist, a clearly visible smooth six-pack, defined arms and legs',
'nam-docon':'a big, strong, heavily muscled build: massive thick chest, big round shoulders, very thick arms, wide back, thick powerful thighs, a solid stomach with softly visible abs; smooth full muscles',
'nam-thuong':'an ordinary everyday build: a normal man who does not train, average shoulders and arms, a soft flat-ish stomach with no visible abs, a little natural softness at the waist; healthy',
'nam-thuacan':'an overweight build: a round soft belly over the waistband, soft chest, full soft arms and thighs, a rounder fuller face; no visible abs',
'nam-beophi':'an obese build: a very large round heavy belly hanging a little over the waistband, soft heavy chest, thick soft arms and thick legs, a full round face with full cheeks and a soft double chin; dignified and friendly',
'nam-gia':'now about 75 years old, a healthy, likeable grandfather of average weight: a slightly rounded soft belly, softer chest, slimmer arms and legs; smooth simplified older skin with a few soft wrinkles, no spots, no blotches',
'nam-giabeo':'now about 72 years old and overweight, a likeable grandfather: a big round soft belly over the waistband, soft chest, slimmer arms and legs, a fuller face; smooth simplified older skin with a few soft wrinkles, no spots, no blotches',
'nu-gay':'a very slim build: narrow shoulders, thin arms, slim legs, flat stomach, a light hint of collarbones; healthy, not sick',
'nu-skinnyfat':"a 'skinny fat' build: slim arms, slim shoulders and slim legs with a soft, slightly round lower belly that rests gently on the waistband; no visible abs and no muscle definition",
'nu-candoi':'an average healthy build, natural, lightly toned',
'nu-sanchac':'a fit, toned athletic build: softly defined shoulders and arms, a flat firm stomach with a gentle vertical abs line, strong toned legs; feminine and natural, not a bodybuilder',
'nu-dongho':'a balanced hourglass build: natural fuller hips and thighs and a small waist, lightly toned',
'nu-thuong':'an ordinary everyday build: a normal woman who does not train, soft natural curves, a gently rounded soft stomach with no visible abs, soft arms; healthy',
'nu-thuacan':'an overweight build: a soft round belly over the waistband, full soft arms, full hips and thighs, a rounder fuller face; no visible abs',
'nu-beophi':'an obese build: a large round soft belly over the waistband, thick soft arms, wide hips, thick legs, a full round face with full cheeks and a soft double chin; dignified and friendly',
'nu-gia':'now about 70 years old, a healthy, likeable grandmother of average weight: a slightly rounded soft belly, soft arms; smooth simplified older skin with a few soft wrinkles, no spots, no blotches',
'nu-giabeo':'now about 70 years old and overweight, a likeable grandmother: a big round soft belly over the waistband, full soft arms, wide hips, a fuller face; smooth simplified older skin with a few soft wrinkles, no spots, no blotches',
}
TOC={'nam':'short black hair with natural volume, rising from the middle of the forehead and swept straight back, evenly to both sides, mirror-symmetrical, no side parting, neat short sides','nu':'black hair tied up in a neat round bun on top of the head, a clean natural hairline with a few soft short strands at the temples, the same on both sides',
'nam-gia':'the same short swept-back hairstyle, the same on both sides, but silver-white; silver-grey eyebrows, kind smile lines around the eyes','nu-gia':'the same neat round bun on top of the head, but silver-grey; grey-brown eyebrows, kind smile lines around the eyes'}
TOCSAU={'nam':'short black hair, neat and calm from behind: combed back and down in soft clean strands, one smooth rounded outline, softly tapered at the nape; no notch, no parting, no tuft, no cowlick','nu':'black hair combed smoothly up from the nape into the neat round bun on top of the head',
'nam-gia':'the same short neat hair from behind, combed back and down, one smooth rounded outline, softly tapered at the nape, natural silver-grey with darker grey strands in between; no notch, no parting, no tuft, not a white cap','nu-gia':'silver-grey hair combed smoothly up from the nape into the neat round bun on top of the head'}
LUNG={'nam-vshape':'BACK: beautiful simplified athletic back made of a few big, soft, clean shapes that are clearly readable: the trapezius running from the neck to the shoulders and down in a long diamond, round rear shoulders, two shoulder blades, and wide lats that sweep from the armpits down to the narrow waist, two gentle columns beside the spine above the waistband; the back of the arms with a soft triceps shape.','nam-docon':'BACK: massive, thick, powerful back made of a few big, soft, clean shapes that are clearly readable: a full trapezius running from the neck to the shoulders and down in a long diamond, very round rear shoulders, two shoulder blades, thick wide lats from the armpits to the waist, two strong columns beside the spine above the waistband; the back of the thick arms with a soft triceps shape.','nu-sanchac':'BACK: a toned feminine back with soft shoulder blades and two gentle columns beside the spine.'}
DO={'nam':'fitted mid-thigh navy-blue training shorts with a cobalt-blue elastic waistband, plain navy sides without any stripe, fine stitched hems, one flat smooth modest front panel; no shirt','nu':'a modest full-coverage navy-blue sports crop top with wide straps and a cobalt-blue band under the chest, and fitted mid-thigh navy-blue training shorts with a cobalt-blue elastic waistband, plain navy sides without any stripe, fine stitched hems, one flat smooth modest front panel'}
KIEU=('STYLE: an adult hero of a high-end CG animated feature film, an appealing stylised 3D animated character with adult proportions, not a photo and not a real person: smooth clean surfaces, beautiful simplified correct anatomy, light warm beige skin, never orange, with soft subsurface scattering, a charming face with big expressive brown eyes, a soft nose and a friendly closed-mouth smile, stylised hair with volume and clean strands. No visible veins, no muscle fibres, no skin blotches, no oily shine. Polished, lovable, solid, high detail. '
'HANDS AND FEET: elegant, natural, relaxed, exactly five fingers and five toes each, barefoot. LIGHT: soft even studio light from the front and slightly above, clear gentle shading that shows the form, no hard shadows, no coloured light, no rim light. '
'The whole body from hair to toes is visible. BACKGROUND: fully transparent, only the character, no floor, no cast shadow, no glow, no text. Neutral, respectful fitness-app presentation of an adult. No jewellery, no tattoos.')
THE={'':'standing perfectly straight, facing the viewer; the left and right half of the body match like in a mirror: same shoulder height, same arms, same legs, navel exactly in the middle, both feet side by side pointing forward',
'sau':'standing perfectly straight, seen from BEHIND; the left and right half of the body match like in a mirror; only the back of the head, hair, ears and neck are visible, never the face; the light comes from the middle behind the camera, so the left and the right half of the back are shaded exactly the same; one soft spine furrow runs exactly in the middle from the neck down to the waistband, with a soft shoulder blade on each side, as fits the body type',
'ben':'standing perfectly straight in a pure SIDE PROFILE, facing the LEFT edge of the picture; only the arm nearer to the viewer is visible, hanging relaxed in front of the body; the other arm is hidden behind the body',
'cheo':'standing perfectly straight in a THREE-QUARTER front view, head and body turned 45 degrees towards the LEFT edge of the picture, eyes looking in the same direction as the nose'}
NHIN={'':'','sau':' seen from behind','ben':' seen from the side','cheo':' seen in three-quarter view'}
tach=lambda m:(m.rsplit('-',1) if m.endswith(('-sau','-ben','-cheo')) else (m,''))
def mau(m): # ảnh mẫu kèm lời giải thích
    i,q=tach(m); s=i.split('-')[0]; g=GOC[s]; L=[]
    if q: L.append((f'v/{i}.png','is the approved character seen from the FRONT: take the same person, face, hair, skin colour, age, body type, clothes and rendering style'))
    if i!=g: L.append((f'v/{g}{"-"+q if q else ""}.png',('is the approved main character of the app'+(' in this same view, with another body' if q else '')+': take '+('the look of the face from this angle, ' if q in('ben','cheo') else 'the same person (same face, same friendly expression, eyes looking at the viewer), ' if not q else '')+'the same hair, skin colour, clothes, light and rendering style, but NOT the body')))
    elif not q: L.append((f'thu/{s}-mau.png','shows the person and the rendering style: take the same face, skin colour and rendering style'))
    return L
def prompt(m):
    i,q=tach(m); s=i.split('-')[0]; toc=(TOCSAU if q=='sau' else TOC)[s+'-gia' if '-gia' in i else s]; lung=' '+LUNG[i] if q=='sau' and i in LUNG else ''; ai={'nam':'an adult Vietnamese man','nu':'an adult Vietnamese woman'}[s]
    return (f"Create the final render of {ai}, the character of our fitness app. Reference image 1 is a grey 3D blockout{NHIN[q]}. Take from it EXACTLY: the pose, the camera, the framing, position and size in the picture, the complete outline and all body proportions (head size, shoulder, chest, waist, belly, hip, arm, forearm, thigh and calf widths), the places of hands and feet, the garment edges. Do not make the body slimmer, fatter or more muscular than the blockout. POSE: {THE[q]}. "
        +' '.join(f'Reference image {k+2} {t}.' for k,(_,t) in enumerate(mau(m)))+f" BODY TYPE exactly as in the blockout: {'the SAME person, ' if '-gia' in i else ''}{DANG[i]}.{lung} HAIR: {toc}{NHIN[q]}. CLOTHES{NHIN[q]}: {DO[s]}. {KIEU}")
P=', '.join(f'[PROMPT_{k}, ["{D}/k/x-{m}.jpg", {", ".join(f'"{D}/{t}"' for t,_ in mau(m))}], "{D}/v/{m}.png"]' for k,m in enumerate(ids))
print(f"""You are a character artist. Generate exactly {len(ids)} images with your image generation tool and save them to the given paths. Do it all in ONE exec cell, then stop. Do not read the imagegen SKILL.md or any other file, do not list directories, do not ask questions, do not view or regenerate the results.

// @exec: {{"yield_time_ms": 240000}}
const P = [{P}];
const rs = await Promise.all(P.map(([prompt, refs]) => tools.image_gen__imagegen({{ prompt, referenced_image_paths: refs, transparent_background: true }})));
for (const [k, r] of rs.entries()) {{ const f = r.output_hint.match(/ as (\\S+\\.png)/)[1]; await tools.exec_command({{ cmd: `cp "${{f}}" "${{P[k][2]}}"` }}); text(P[k][2]); }}

Use these prompts word for word (portrait 2:3, 1024x1536):
""")
for k,m in enumerate(ids): print(f'PROMPT_{k} = "{prompt(m)}{" "+them if them else ""}"\n')
