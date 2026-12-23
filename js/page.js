// Release switch (js/config.js). On this computer only, ?released=1 or ?released=0 previews either state.
let released = window.RAC_RELEASED === true;
if (['localhost', '127.0.0.1'].includes(location.hostname)) {
  const p = new URLSearchParams(location.search).get('released');
  if (p !== null) released = p === '1';
}
document.querySelectorAll('[data-when]').forEach((el) => {
  el.hidden = (el.dataset.when === 'released') !== released;
  if (released && el.dataset.href) el.href = el.dataset.href;
});

// solid top bar once the hero is scrolled past, so the links stay readable over cards
const bar = document.querySelector('.bar');
const onScroll = () => bar.classList.toggle('solid', scrollY > 40);
addEventListener('scroll', onScroll, { passive: true });
onScroll();

// copy the install line
const copy = document.getElementById('copy');
copy.addEventListener('click', async () => {
  const cmd = document.getElementById('cmd');
  try {
    await navigator.clipboard.writeText(cmd.textContent);
    copy.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren(cmd); // no clipboard access: select it instead
    copy.textContent = 'Selected';
  }
  setTimeout(() => { copy.textContent = 'Copy'; }, 2000);
});
