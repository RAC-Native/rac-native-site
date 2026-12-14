// Screenshot slots: a figure.shot with data-src shows the image once the file exists.
// Drop a JPG at the path written in its caption and reload, nothing else to change.
document.querySelectorAll('.shot[data-src]').forEach((fig) => {
  const img = new Image();
  img.onload = () => {
    fig.style.backgroundImage = `url("${fig.dataset.src}")`;
    fig.classList.add('has-img');
  };
  img.src = fig.dataset.src;
});

// solid top bar once the hero is scrolled past, so the links stay readable over cards
const bar = document.querySelector('.bar');
const onScroll = () => bar.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();
