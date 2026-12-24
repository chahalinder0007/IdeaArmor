const form = document.getElementById('contact'), status = document.getElementById('status'), button = form.querySelector('button');
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (button.disabled) return;
  button.disabled = true;
  status.className = '';
  status.textContent = 'Sending…';
  const abort = new AbortController(), timer = setTimeout(() => abort.abort(), 20000);
  try {
    const response = await fetch(form.dataset.to, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: form.elements.name.value.trim(), email: form.elements.email.value.trim(), contactNumber: form.elements.phone.value.trim() }),
      signal: abort.signal,
    });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    form.reset();
    status.textContent = 'Thank you. We have your details and will contact you.';
  } catch (error) {
    console.error(error);
    status.className = 'bad';
    status.textContent = "We couldn't confirm that your details were sent. Please try again" + (form.dataset.email ? ', or write to ' + form.dataset.email : ' in a few minutes') + '.';
  } finally {
    clearTimeout(timer);
    button.disabled = false;
  }
});
