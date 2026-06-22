export function burstConfetti() {
  if (typeof document === 'undefined') return;
  const colors = ['#7c5cfc', '#ff4fd8', '#3ee6c4', '#ffb648'];
  for (let i = 0; i < 60; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.background = colors[i % colors.length];
    document.body.appendChild(piece);
    const angle = Math.random() * Math.PI * 2;
    const dist = 200 + Math.random() * 420;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 100;
    const rot = Math.random() * 720 - 360;
    piece.animate(
      [
        { transform: 'translate(-50%,-50%) translate(0,0) rotate(0deg)', opacity: 1 },
        { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px) rotate(${rot}deg)`, opacity: 0 },
      ],
      { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.16,1,.3,1)' }
    );
    setTimeout(() => piece.remove(), 1700);
  }
}
