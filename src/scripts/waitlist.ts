const card = document.querySelector<HTMLElement>('#kit-card')!
const endpoint = card.dataset.endpoint
const form = card.querySelector<HTMLFormElement>('#kit-form')
const start = card.querySelector<HTMLElement>('#kit-start')!
const action = card.querySelector<HTMLElement>('#kit-action')!
const title = action.querySelector('h2')!
const message = action.querySelector('p')!
const button = action.querySelector('button')!
const error = card.querySelector<HTMLElement>('.kit-error')!

function panel(heading: string, details: string, label?: string) {
  start.hidden = true
  action.hidden = false
  title.textContent = heading
  message.textContent = details
  button.textContent = label || ''
  button.hidden = !label
  title.focus()
}

type Attribution = { source: string; campaign: string }

async function send(
  payload: Record<string, string | boolean | Attribution>,
  submit: HTMLButtonElement,
) {
  if (!endpoint || submit.disabled) return false
  submit.disabled = true
  card.setAttribute('aria-busy', 'true')
  error.textContent = ''
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
    })
    if (response.status === 202) return true
    if (response.status === 400) {
      error.textContent = payload.type === 'Signup'
        ? 'Check your name, organisation and email address. Use letters, spaces, apostrophes or hyphens for names.'
        : 'This link is invalid or has expired. Open the most recent email or contact us below.'
    } else if (response.status === 429) {
      error.textContent = 'Too many requests. Wait a minute and try again.'
    } else {
      throw new Error('Unavailable')
    }
  } catch {
    error.textContent = 'We couldn’t confirm your request. Try again in a minute or email us below.'
  } finally {
    submit.disabled = false
    card.removeAttribute('aria-busy')
  }
  return false
}

// Email scanners can open a link. Only a separate button press may change consent.
const match = /^#(confirm|withdraw)=(.*)$/.exec(location.hash)
if (match) {
  const [, intent, token] = match
  history.replaceState(null, '', location.pathname)
  const confirm = intent === 'confirm'
  if (!endpoint || !/^[a-zA-Z0-9._-]{20,1024}$/.test(token)) {
    panel('Check your link', 'We couldn’t verify this request. Please contact us below. Your preferences haven’t changed.')
  } else {
    panel(
      confirm ? 'Join the waitlist?' : 'Stop these emails?',
      confirm ? 'Receive early access updates and invitations to SOC exercises. Unsubscribe at any time.' : 'Decline this request or stop marketing emails for the membership linked to this message.',
      confirm ? 'Confirm my signup' : 'Unsubscribe',
    )
    button.addEventListener('click', async () => {
      if (await send({ type: confirm ? 'Confirm' : 'Withdraw', token }, button)) {
        panel(
          confirm ? 'You’re on the list' : 'Request processed',
          confirm ? 'Thanks for joining. You can use the kit in your welcome email right away.' : 'This request or membership is now inactive. If you have since rejoined, use your latest email.',
        )
      }
    })
  }
} else if (form && endpoint) {
  const submit = form.querySelector('button')!
  const query = new URLSearchParams(location.search)
  const channels = new Map([
    ['linkedin', 'LinkedIn'], ['youtube', 'YouTube'], ['partner', 'Partner'], ['community', 'Community'],
    ['event', 'Event'], ['newsletter', 'Newsletter'], ['website', 'Website'], ['search', 'Search'],
  ])
  const themes = new Map([
    ['handover-check', 'Shift handover'],
    ['client-onboarding', 'Client onboarding'],
  ])
  const single = (key: string) => query.getAll(key).length === 1 ? query.get(key)! : ''
  const source = single('utm_source')
  const campaign = single('utm_campaign')
  const known = channels.has(source) && themes.has(campaign)
  const share = form.querySelector<HTMLInputElement>('input[name=share_source]')!
  if (known) {
    form.querySelector<HTMLElement>('#promotion-label')!.textContent = channels.get(source) + ' · ' + themes.get(campaign)
    form.querySelector<HTMLElement>('#share-promotion')!.hidden = false
  }
  const updates = form.querySelector<HTMLInputElement>('input[name=updates]')!
  updates.addEventListener('change', () => {
    submit.querySelector('span')!.textContent = updates.checked ? 'Send the kit and signup link' : 'Email me the kit'
  })
  form.addEventListener('submit', async event => {
    event.preventDefault()
    const data = new FormData(form)
    const value = (key: string) => String(data.get(key) || '').trim()
    const wantsUpdates = updates.checked
    const sent = await send({
      type: 'Signup', offer: 'ShiftKit', policy: 'shift-kit-v1', updates: wantsUpdates,
      ...(known && share.checked ? { attribution: { source, campaign } } : {}),
      first_name: value('first_name'), last_name: value('last_name'), email: value('email'),
      company: value('company'), segment: value('segment'), website: value('website'),
    }, submit)
    if (sent) {
      form.reset()
      panel('Check your inbox', 'Look for the two-shift kit from Cyentific. We send one copy per address in 24 hours. ' +
        (wantsUpdates ? 'Confirm updates within 48 hours using the link in your email. If you requested only the kit earlier today, contact us below to change your choice.' : 'Your marketing preferences haven’t changed.'))
    }
  })
  form.hidden = false
}
export {}
