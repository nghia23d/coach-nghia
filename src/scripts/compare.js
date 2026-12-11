// Thanh kéo so sánh trước/sau (.cmp): kéo input range để đổi vị trí đường chia.
export function initCompare() {
  document.querySelectorAll('.cmp').forEach((c) => {
    const r = c.querySelector('input[type=range]');
    const set = () => c.style.setProperty('--p', `${r.value}%`);
    r.addEventListener('input', set); set();
  });
}
