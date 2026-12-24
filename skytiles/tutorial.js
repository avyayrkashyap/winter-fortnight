const $ = id => document.getElementById(id)

for (const art of document.querySelectorAll('[data-art]')) art.append($('pictures-art').content.cloneNode(true))

function view({ step, allowed, pictures }) {
  return ['welcome', allowed ? 'access-on' : 'access', pictures ? 'pictures-on' : 'pictures', 'switch', 'space', 'focus'][step]
}

window.skytiles.onTutorial(state => {
  const now = $(view(state))
  // The two steps to try out: once it's done, moving on is the main thing.
  for (const what of ['switch', 'space']) {
    const done = state.did.includes(what), button = $(what).querySelector('button')
    $(what).querySelector('.status span').textContent = done ? 'That’s it' : 'Try it now'
    button.textContent = done ? 'Continue' : 'Skip'
    button.classList.toggle('main', done)
  }
  const [yes, no] = $('focus').querySelectorAll('button')
  yes.textContent = state.hideOthers ? 'Keep on' : 'Turn on'
  no.textContent = state.hideOthers ? 'Turn off' : 'Not now'

  $('progress').hidden = !state.step
  $('progress').ariaLabel = `Step ${state.step} of 5`
  ;[...$('progress').children].forEach((mark, i) => mark.classList.toggle('lit', i < state.step))
  if (!now.hidden) return
  for (const section of document.querySelectorAll('section')) section.hidden = section !== now
  now.querySelector('.main')?.focus() // so Return goes on
})

document.addEventListener('click', ({ target }) => {
  const { step, do: action, value } = target.closest('button')?.dataset ?? {}
  if (step) window.skytiles.tutorial('step', Number(step))
  if (action) window.skytiles.tutorial(action, value === 'on')
})
