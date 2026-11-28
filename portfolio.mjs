const projects = {
  release: {
    title: 'Release Room', stack: 'JAVASCRIPT · DEPENDENCY GRAPH · LOCAL STORAGE',
    brief: 'A browser simulator for three fictional releases inspired by real engineering work. The same planner powers verification gates and rollback.',
    points: ['Compute dependency stages so independent work can be verified in parallel.', 'Find the downstream steps affected by a rollback and reopen them in reverse dependency order.', 'Keep scenario state in local storage and export a JSON report with verification criteria and activity.'],
    repo: 'release-room',
  },
  assistant: {
    title: 'Ask Sreehitha', stack: 'JAVASCRIPT · RETRIEVAL · NODE.JS',
    brief: 'A portfolio chatbot that answers questions from curated work and project records.',
    points: ['Rank known passages by matching user terms and show the evidence inside the chat.', 'Share one retrieval engine between the browser and a Node.js JSON API.', 'Test answer routing, API input validation, and handling for unsupported questions.'],
    repo: 'ask-sreehitha',
  },
  signal: {
    title: 'Signal Route', stack: 'JAVASCRIPT · ESM PACKAGE · GRAPH VALIDATION',
    brief: 'A browser puzzle where players batch independent tasks and unlock stories from my work.',
    points: ['Convert task dependencies into execution stages and show why each blocked task must wait.', 'Report a concrete cycle when the input graph cannot be planned.', 'Package the same zero-dependency planner as an ES module that can be installed from GitHub.'],
    repo: 'signal-route',
  },
};

const dialog = document.querySelector('#case-study');
const motion = document.querySelector('#motion');
const art = document.querySelector('.art');
const preference = matchMedia('(prefers-reduced-motion: reduce)');
let paused = preference.matches;

function updateMotion() {
  document.documentElement.classList.toggle('paused', paused);
  motion.setAttribute('aria-pressed', String(paused));
  motion.textContent = paused ? 'Resume motion' : 'Pause motion';
  if (paused) {
    art.style.removeProperty('--tilt-x');
    art.style.removeProperty('--tilt-y');
  }
}
motion.addEventListener('click', () => { paused = !paused; updateMotion(); });
preference.addEventListener('change', event => { paused = event.matches; updateMotion(); });
updateMotion();

art.addEventListener('pointermove', event => {
  if (paused || event.pointerType !== 'mouse') return;
  const box = art.getBoundingClientRect();
  const horizontal = (event.clientX - box.left) / box.width - .5;
  const vertical = (event.clientY - box.top) / box.height - .5;
  art.style.setProperty('--tilt-x', String(vertical * -12) + 'deg');
  art.style.setProperty('--tilt-y', String(horizontal * 14) + 'deg');
});
art.addEventListener('pointerleave', () => {
  art.style.removeProperty('--tilt-x');
  art.style.removeProperty('--tilt-y');
});

document.querySelectorAll('[data-project]').forEach(button => {
  button.addEventListener('click', () => {
    const project = projects[button.dataset.project];
    document.querySelector('#case-title').textContent = project.title;
    document.querySelector('#case-stack').textContent = project.stack;
    document.querySelector('#case-brief').textContent = project.brief;
    document.querySelector('#case-points').replaceChildren(...project.points.map(text => {
      const item = document.createElement('li');
      item.textContent = text;
      return item;
    }));
    document.querySelector('#case-demo').href = 'https://sreehithag97.github.io/' + project.repo + '/';
    document.querySelector('#case-source').href = 'https://github.com/sreehithag97/' + project.repo;
    dialog.showModal();
  });
});

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('entered');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });
  document.querySelectorAll('.project, .timeline, .contact').forEach(node => observer.observe(node));
}
