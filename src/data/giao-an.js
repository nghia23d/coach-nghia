// Dữ liệu cho công cụ "Giáo án miễn phí" (/cong-cu/giao-an/). Logic ở src/scripts/giao-an.js.
// img = id bài tập trong free-exercise-db (ảnh tải về public/assets/bai-tap/<img>.webp bằng `npm run bai-tap`).
// place: g = phòng gym, h = tại nhà (tạ đơn + ghế). lv: 1 = người mới tập được, 2 = cần nền tảng.

export const EX = {
  squat: [
    { n: 'Goblet squat (cầm tạ đơn trước ngực)', img: 'Goblet_Squat', place: 'gh', lv: 1 },
    { n: 'Squat thanh đòn', img: 'Barbell_Squat', place: 'g', lv: 2 },
    { n: 'Đạp đùi trên máy', img: 'Leg_Press', place: 'g', lv: 1 },
    { n: 'Squat tạ đơn hai tay', img: 'Dumbbell_Squat', place: 'h', lv: 1 },
  ],
  hinge: [
    { n: 'Romanian deadlift tạ đơn', img: 'Stiff-Legged_Dumbbell_Deadlift', place: 'gh', lv: 1 },
    { n: 'Romanian deadlift thanh đòn', img: 'Romanian_Deadlift', place: 'g', lv: 2 },
    { n: 'Hip thrust thanh đòn', img: 'Barbell_Hip_Thrust', place: 'g', lv: 1 },
    { n: 'Glute bridge (nâng hông)', img: 'Butt_Lift_Bridge', place: 'h', lv: 1 },
  ],
  pushH: [
    { n: 'Đẩy ngực tạ đơn', img: 'Dumbbell_Bench_Press', place: 'gh', lv: 1 },
    { n: 'Đẩy ngực thanh đòn', img: 'Barbell_Bench_Press_-_Medium_Grip', place: 'g', lv: 2 },
    { n: 'Đẩy ngực dốc lên tạ đơn', img: 'Incline_Dumbbell_Press', place: 'gh', lv: 1 },
    { n: 'Hít đất', img: 'Pushups', place: 'h', lv: 1 },
  ],
  pushV: [
    { n: 'Đẩy vai tạ đơn ngồi', img: 'Seated_Dumbbell_Press', place: 'gh', lv: 1 },
    { n: 'Đẩy vai thanh đòn đứng', img: 'Standing_Military_Press', place: 'g', lv: 2 },
    { n: 'Arnold press', img: 'Arnold_Dumbbell_Press', place: 'gh', lv: 1 },
  ],
  pullV: [
    { n: 'Kéo xô máy (lat pulldown)', img: 'Wide-Grip_Lat_Pulldown', place: 'g', lv: 1 },
    { n: 'Hít xà (pull-up)', img: 'Pullups', place: 'g', lv: 2 },
    { n: 'Kéo xô tay hẹp', img: 'Close-Grip_Front_Lat_Pulldown', place: 'g', lv: 1 },
    { n: 'Chèo tạ đơn ghế dốc', img: 'Dumbbell_Incline_Row', place: 'h', lv: 1 },
  ],
  pullH: [
    { n: 'Chèo cáp ngồi', img: 'Seated_Cable_Rows', place: 'g', lv: 1 },
    { n: 'Chèo tạ đơn một tay', img: 'One-Arm_Dumbbell_Row', place: 'gh', lv: 1 },
    { n: 'Chèo thanh đòn cúi người', img: 'Bent_Over_Barbell_Row', place: 'g', lv: 2 },
  ],
  lunge: [
    { n: 'Split squat tạ đơn', img: 'Split_Squat_with_Dumbbells', place: 'gh', lv: 1 },
    { n: 'Bước lên bục tạ đơn', img: 'Dumbbell_Step_Ups', place: 'gh', lv: 1 },
    { n: 'Lunge tạ đơn', img: 'Dumbbell_Lunges', place: 'gh', lv: 1 },
  ],
  curl: [
    { n: 'Móc đùi trên máy', img: 'Lying_Leg_Curls', place: 'g', lv: 1 },
    { n: 'Glute bridge một chân', img: 'Single_Leg_Glute_Bridge', place: 'h', lv: 1 },
  ],
  calf: [{ n: 'Nhón bắp chân', img: 'Standing_Calf_Raises', place: 'gh', lv: 1 }],
  side: [
    { n: 'Nâng tạ đơn sang ngang', img: 'Side_Lateral_Raise', place: 'gh', lv: 1 },
    { n: 'Face pull dây cáp', img: 'Face_Pull', place: 'g', lv: 1 },
    { n: 'Bay vai sau tạ đơn', img: 'Reverse_Flyes', place: 'gh', lv: 1 },
  ],
  bi: [
    { n: 'Cuốn tạ đơn', img: 'Dumbbell_Bicep_Curl', place: 'gh', lv: 1 },
    { n: 'Cuốn búa', img: 'Hammer_Curls', place: 'gh', lv: 1 },
  ],
  tri: [
    { n: 'Kéo cáp tay sau', img: 'Triceps_Pushdown', place: 'g', lv: 1 },
    { n: 'Chống đẩy ghế (dips ghế)', img: 'Bench_Dips', place: 'h', lv: 1 },
  ],
  core: [
    { n: 'Plank', img: 'Plank', place: 'gh', lv: 1 },
    { n: 'Dead bug', img: 'Dead_Bug', place: 'gh', lv: 1 },
    { n: 'Plank nghiêng', img: 'Side_Bridge', place: 'gh', lv: 1 },
    { n: 'Pallof press', img: 'Pallof_Press', place: 'g', lv: 1 },
  ],
};

// Bài sửa tư thế đưa vào phần khởi động, theo vấn đề khách chọn
export const FIX = {
  lung: [{ n: 'Dead bug', img: 'Dead_Bug', d: '2 × 8 mỗi bên' }, { n: 'Mèo bò (cat-cow)', img: 'Cat_Stretch', d: '1 × 10 nhịp chậm' }],
  co: [{ n: 'Siết cổ tĩnh trước sau', img: 'Isometric_Neck_Exercise_-_Front_And_Back', d: '2 × 10 giây mỗi hướng' }, { n: 'Giãn cổ nghiêng', img: 'Side_Neck_Stretch', d: '2 × 20 giây mỗi bên' }],
  vai: [{ n: 'Kéo dây kháng lực mở vai', img: 'Band_Pull_Apart', d: '2 × 15' }, { n: 'Bay vai sau tạ nhẹ', img: 'Reverse_Flyes', d: '2 × 12' }],
  bung: [{ n: 'Plank', img: 'Plank', d: '2 × 30 giây' }],
  pin: [{ n: 'Đạp xe nhẹ khởi động', img: 'Air_Bike', d: '3 phút' }],
  ngu: [{ n: 'Giãn cơ gập hông', img: 'Kneeling_Hip_Flexor', d: '2 × 30 giây mỗi bên' }],
  goi: [{ n: 'Glute bridge', img: 'Butt_Lift_Bridge', d: '2 × 12' }, { n: 'Bước lên bục thấp', img: 'Dumbbell_Step_Ups', d: '2 × 8 mỗi chân' }],
};

// Ngày tập: danh sách [nhóm động tác, biến thể]. Buổi ngắn chỉ lấy các bài đầu.
export const DAYS = {
  A: { name: 'Toàn thân A', slots: [['squat', 0], ['pushH', 0], ['pullH', 0], ['hinge', 0], ['side', 0], ['core', 0], ['bi', 0]] },
  B: { name: 'Toàn thân B', slots: [['hinge', 2], ['pushV', 0], ['pullV', 0], ['lunge', 0], ['tri', 0], ['core', 1], ['calf', 0]] },
  C: { name: 'Toàn thân C', slots: [['squat', 2], ['pushH', 2], ['pullV', 2], ['lunge', 1], ['side', 2], ['core', 2], ['bi', 1]] },
  UA: { name: 'Thân trên A', slots: [['pushH', 0], ['pullH', 0], ['pushV', 0], ['pullV', 0], ['side', 0], ['bi', 0], ['tri', 0]] },
  LA: { name: 'Thân dưới A', slots: [['squat', 0], ['hinge', 0], ['lunge', 0], ['curl', 0], ['calf', 0], ['core', 0], ['core', 2]] },
  UB: { name: 'Thân trên B', slots: [['pushH', 2], ['pullV', 2], ['pushV', 2], ['pullH', 1], ['side', 1], ['bi', 1], ['tri', 1]] },
  LB: { name: 'Thân dưới B', slots: [['hinge', 2], ['squat', 2], ['lunge', 1], ['curl', 1], ['calf', 0], ['core', 1], ['core', 3]] },
  PU: { name: 'Đẩy (ngực, vai, tay sau)', slots: [['pushH', 0], ['pushV', 0], ['pushH', 2], ['side', 0], ['tri', 0], ['tri', 1], ['core', 0]] },
  PL: { name: 'Kéo (lưng, tay trước)', slots: [['pullV', 0], ['pullH', 0], ['pullH', 1], ['side', 1], ['bi', 0], ['bi', 1], ['core', 1]] },
  LG: { name: 'Chân', slots: [['squat', 2], ['hinge', 0], ['lunge', 0], ['curl', 0], ['calf', 0], ['core', 2], ['core', 3]] },
};
// Số buổi/tuần → các ngày tập và thứ trong tuần
export const SPLITS = {
  2: { days: ['A', 'B'], when: ['Thứ 3', 'Thứ 6'], label: 'Toàn thân 2 buổi' },
  3: { days: ['A', 'B', 'C'], when: ['Thứ 2', 'Thứ 4', 'Thứ 6'], label: 'Toàn thân 3 buổi' },
  4: { days: ['UA', 'LA', 'UB', 'LB'], when: ['Thứ 2', 'Thứ 3', 'Thứ 5', 'Thứ 6'], label: 'Trên/Dưới 4 buổi' },
  5: { days: ['UA', 'LA', 'PU', 'PL', 'LG'], when: ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 6', 'Thứ 7'], label: 'Trên/Dưới + Đẩy/Kéo/Chân' },
};
// Số bài mỗi buổi theo thời lượng (phút)
export const PER_SESSION = { 45: 4, 60: 5, 90: 7 };
// Nhóm cơ chính của từng kiểu động tác, để đếm số hiệp mỗi tuần (khuyến nghị ~10–20 hiệp/nhóm cơ/tuần, Schoenfeld 2017; Baz-Valle 2022)
export const MUSCLE = { squat: ['Đùi trước', 'Mông'], hinge: ['Đùi sau', 'Mông'], pushH: ['Ngực', 'Tay sau'], pushV: ['Vai'], pullV: ['Lưng'], pullH: ['Lưng'], lunge: ['Đùi trước', 'Mông'], curl: ['Đùi sau'], calf: ['Bắp chân'], side: ['Vai'], bi: ['Tay trước'], tri: ['Tay sau'], core: ['Bụng'] };

// Giai đoạn theo tháng. main = bài đa khớp (2 bài đầu), acc = bài phụ.
export const PHASES = [
  { name: 'Nền tảng', months: [1], sets: [3, 2], main: '3 × 10–12', acc: '2 × 12–15', rir: 'Dừng khi còn 3 rep', rest: '60–90 giây', goal: 'Học đúng kỹ thuật, quen nhịp tập. Tạ nhẹ, không cố.' },
  { name: 'Tăng tiến', months: [2, 3], sets: [4, 3], main: '4 × 8–10', acc: '3 × 10–15', rir: 'Còn 1–2 rep', rest: 'Bài chính 2 phút, bài phụ 60–75 giây', goal: 'Mỗi tuần thêm rep hoặc thêm tạ nhỏ (1–2,5 kg).' },
  { name: 'Tăng cường', months: [4, 5, 6], sets: [4, 3], main: '4 × 6–8', acc: '3 × 8–12', rir: 'Còn 1–2 rep', rest: 'Bài chính 2–3 phút, bài phụ 75–90 giây', goal: 'Nâng sức mạnh bài chính, giữ kỹ thuật chặt.' },
  { name: 'Chuyên sâu', months: [7, 8, 9], sets: [4, 3], main: 'Xen kẽ tuần 4 × 5–6 và 3 × 10–12', acc: '3 × 10–15', rir: 'Hiệp cuối còn 0–1 rep', rest: 'Bài chính 2–3 phút, bài phụ 60–90 giây', goal: 'Đổi kích thích theo tuần để tiếp tục tiến bộ.' },
];

// Thực đơn mẫu một ngày (ước lượng, món Việt dễ mua). Công cụ chọn mức gần nhất với calo mục tiêu.
export const MENUS = [
  { kcal: 1500, p: 105, meals: [
    ['Sáng', '2 trứng luộc, 1 ổ bánh mì nhỏ, cà phê đen ít đường'],
    ['Trưa', '1 chén cơm, 150 g ức gà hoặc cá kho, rau luộc, canh'],
    ['Xế', '1 hũ sữa chua không đường, 1 trái chuối'],
    ['Tối', '1 chén cơm nhỏ, đậu hũ sốt cà, 100 g thịt nạc, rau xào ít dầu'],
  ] },
  { kcal: 1800, p: 125, meals: [
    ['Sáng', '2 trứng + 1 lòng trắng, 1 ổ bánh mì, 1 ly sữa tươi không đường'],
    ['Trưa', '1,5 chén cơm, 150 g thịt bò xào hoặc cá, rau, canh'],
    ['Xế', '1 hũ sữa chua, 1 nắm đậu phộng hoặc hạt (20 g)'],
    ['Tối', '1 chén cơm, 150 g ức gà áp chảo, rau luộc, đậu hũ'],
  ] },
  { kcal: 2200, p: 145, meals: [
    ['Sáng', '1 tô phở bò (ít bánh, thêm thịt) hoặc xôi gà nhỏ, 1 ly sữa'],
    ['Trưa', '2 chén cơm, 180 g thịt nạc hoặc cá, rau, canh'],
    ['Xế', '1 ly sữa tươi, 2 trứng luộc, 1 trái chuối'],
    ['Tối', '1,5 chén cơm, 150 g cá hồi hoặc thịt bò, rau, đậu hũ'],
  ] },
  { kcal: 2600, p: 165, meals: [
    ['Sáng', '3 trứng, 1 ổ bánh mì, 1 ly sữa, 1 trái chuối'],
    ['Trưa', '2 chén cơm, 200 g thịt nạc hoặc gà, rau, canh'],
    ['Xế', '1 ly whey hoặc 2 hũ sữa chua, 1 nắm hạt, bánh mì nhỏ'],
    ['Tối', '2 chén cơm, 180 g cá hoặc thịt bò, rau, đậu hũ'],
  ] },
];
