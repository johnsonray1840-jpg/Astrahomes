(() => {
  'use strict';
  const KEYS = { properties: 'astra-demo-properties', buyers: 'astra-demo-buyer-enquiries', sellers: 'astra-demo-seller-enquiries' };
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const safeRead = key => { try { return JSON.parse(localStorage.getItem(key) || '[]'); } catch { return []; } };
  const safeWrite = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };
  const money = value => value ? new Intl.NumberFormat('en-NG', { style: 'currency', currency: 'NGN', maximumFractionDigits: 0 }).format(Number(value)) : 'Price not entered';
  const dateLabel = value => value ? new Date(value).toLocaleDateString('en-NG', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Date unavailable';
  let toastTimer;
  function toast(message) { const el = $('#toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'), 2600); }

  function switchView(name) {
    $$('.view').forEach(view => view.classList.toggle('active', view.id === `view-${name}`));
    $$('.side-link').forEach(button => button.classList.toggle('active', button.dataset.view === name));
    const labels = {
      overview: ['WORKSPACE / OVERVIEW', 'Good morning.', 'A snapshot of the property desk and client activity.'],
      properties: ['PROPERTY DESK / CATALOGUE', 'Property catalogue', 'Add, review and manage property records.'],
      'buyer-leads': ['CLIENT RELATIONS / BUYERS', 'Buyer enquiries', 'Manage private property briefs and follow-up status.'],
      'seller-leads': ['PROPERTY SOURCING / OWNERS', 'Seller enquiries', 'Review property submissions before beginning due diligence.']
    };
    const [eyebrow, title, subtitle] = labels[name];
    $('#view-eyebrow').textContent = eyebrow; $('#view-title').textContent = title; $('#view-subtitle').textContent = subtitle;
    $('#new-property-button').hidden = name !== 'overview' && name !== 'properties';
    if (name === 'properties') renderProperties();
    if (name === 'buyer-leads') renderLeads('buyers', 'buyer-lead-list');
    if (name === 'seller-leads') renderLeads('sellers', 'seller-lead-list');
  }

  function updateCounts() {
    const properties = safeRead(KEYS.properties); const buyers = safeRead(KEYS.buyers); const sellers = safeRead(KEYS.sellers);
    $('#stat-properties').textContent = properties.length;
    $('#stat-published').textContent = properties.filter(item => item.status === 'published').length;
    $('#stat-buyers').textContent = buyers.length; $('#stat-sellers').textContent = sellers.length;
    $('#property-count-side').textContent = properties.length; $('#buyer-count-side').textContent = buyers.length; $('#seller-count-side').textContent = sellers.length;
    renderRecent(properties, buyers, sellers);
  }

  function renderRecent(properties, buyers, sellers) {
    const recentProps = [...properties].sort((a,b) => (b.updatedAt || b.createdAt || '').localeCompare(a.updatedAt || a.createdAt || '')).slice(0,4);
    $('#recent-properties').innerHTML = recentProps.length ? recentProps.map(item => `<div class="recent-row"><div><strong>${escapeHtml(item.title)}</strong><small>${escapeHtml(item.location)} · ${money(item.price)}</small></div><span class="status-tag ${item.status === 'published' ? 'published' : item.status === 'sold' ? 'sold' : ''}">${escapeHtml(item.status)}</span></div>`).join('') : '<div class="empty-state">No properties have been added yet.</div>';
    const allLeads = [...buyers.map(x => ({...x, kind:'Buyer enquiry'})), ...sellers.map(x => ({...x, kind:'Seller enquiry'}))].sort((a,b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0,4);
    $('#recent-enquiries').innerHTML = allLeads.length ? allLeads.map(item => `<div class="recent-row"><div><strong>${escapeHtml(item.name || 'Unnamed contact')}</strong><small>${escapeHtml(item.kind)} · ${escapeHtml(item.location || item.propertyType || 'Property brief')}</small></div><span class="status-tag">${escapeHtml(item.status || 'New')}</span></div>`).join('') : '<div class="empty-state">No enquiries recorded in this browser.</div>';
  }

  function escapeHtml(value) { return String(value ?? '').replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char])); }

  function renderProperties() {
    const search = ($('#property-search')?.value || '').toLowerCase().trim();
    const status = $('#property-status-filter')?.value || 'all';
    const properties = safeRead(KEYS.properties).filter(item => {
      const matchesSearch = `${item.title} ${item.location} ${item.type}`.toLowerCase().includes(search);
      return matchesSearch && (status === 'all' || item.status === status);
    });
    $('#property-list').innerHTML = properties.length ? properties.map(item => `
      <article class="admin-property">
        ${item.imageData || item.imageUrl ? `<img src="${escapeHtml(item.imageData || item.imageUrl)}" alt="">` : '<div class="property-thumb-placeholder">A</div>'}
        <div><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.type)} · ${escapeHtml(item.location)} · ${money(item.price)}</p><span class="property-meta">${item.bedrooms ? escapeHtml(item.bedrooms)+' BED · ' : ''}${item.bathrooms ? escapeHtml(item.bathrooms)+' BATH · ' : ''}${escapeHtml(item.area || 'AREA NOT PROVIDED')}</span><div style="margin-top:10px"><span class="status-tag ${item.status === 'published' ? 'published' : item.status === 'sold' ? 'sold' : ''}">${escapeHtml(item.status)}</span> ${item.authorityConfirmed ? '<span class="status-tag">AUTHORITY CONFIRMED</span>' : '<span class="status-tag">AUTHORITY NOT CONFIRMED</span>'}</div></div>
        <div class="property-actions"><button data-edit="${escapeHtml(item.id)}">Edit</button><button data-delete="${escapeHtml(item.id)}">Delete</button></div>
      </article>`).join('') : '<div class="empty-state large-empty">No matching property records. Add a property only after confirming authority to represent it.</div>';
  }

  function renderLeads(type, targetId) {
    const entries = safeRead(KEYS[type]);
    const target = document.getElementById(targetId);
    target.innerHTML = entries.length ? entries.map(item => {
      const details = Object.entries(item).filter(([key,value]) => !['createdAt','status','name','email','phone'].includes(key) && value).map(([key,value]) => `<p><strong>${escapeHtml(key.replace(/[A-Z]/g,' m$&').replace(/^./, c=>c.toUpperCase()))}:</strong> ${escapeHtml(value)}</p>`).join('');
      return `<article class="lead-card"><div><div class="lead-kind">${type === 'buyers' ? 'PRIVATE BUYER BRIEF' : 'PROPERTY OWNER SUBMISSION'}</div><h3>${escapeHtml(item.name || 'Unnamed contact')}</h3><p class="lead-contact">${escapeHtml(item.email || '')}${item.email && item.phone ? ' · ' : ''}${escapeHtml(item.phone || '')}</p>${details}<time>Received ${dateLabel(item.createdAt)}</time></div><div><select class="lead-status" data-lead-status="${escapeHtml(item.createdAt)}" data-lead-type="${type}" aria-label="Update enquiry status"><option ${item.status==='New'?'selected':''}>New</option><option ${item.status==='Contacted'?'selected':''}>Contacted</option><option ${item.status==='Qualified'?'selected':''}>Qualified</option><option ${item.status==='Inspection scheduled'?'selected':''}>Inspection scheduled</option><option ${item.status==='Closed'?'selected':''}>Closed</option></select></div></article>`;
    }).join('') : `<div class="empty-state large-empty">No ${type === 'buyers' ? 'buyer' : 'seller'} enquiries yet. New submissions from the prototype website will appear here in this browser.</div>`;
  }

  const dialog = $('#property-dialog'); const propertyForm = $('#property-form');
  function openPropertyDialog(item = null) {
    propertyForm.reset(); $('#property-form-feedback').textContent = '';
    $('#property-dialog-title').textContent = item ? 'Edit property' : 'Add a property';
    propertyForm.elements.id.value = item?.id || '';
    ['title','type','location','price','status','bedrooms','bathrooms','area','imageUrl','description'].forEach(key => { if (propertyForm.elements[key]) propertyForm.elements[key].value = item?.[key] || (key === 'status' ? 'draft' : ''); });
    propertyForm.elements.authorityConfirmed.checked = Boolean(item?.authorityConfirmed);
    propertyForm.dataset.imageData = item?.imageData || '';
    dialog.showModal();
  }

  function saveProperty(event) {
    event.preventDefault();
    if (!propertyForm.reportValidity()) return;
    const formData = new FormData(propertyForm);
    const id = formData.get('id') || `prop_${Date.now()}`;
    const properties = safeRead(KEYS.properties);
    const prior = properties.find(item => item.id === id);
    const record = {
      id, title: String(formData.get('title')).trim(), type: String(formData.get('type')), location: String(formData.get('location')).trim(),
      price: Number(formData.get('price')), status: String(formData.get('status')), bedrooms: String(formData.get('bedrooms') || ''), bathrooms: String(formData.get('bathrooms') || ''),
      area: String(formData.get('area') || ''), imageUrl: String(formData.get('imageUrl') || '').trim(), imageData: propertyForm.dataset.imageData || prior?.imageData || '',
      description: String(formData.get('description')).trim(), authorityConfirmed: propertyForm.elements.authorityConfirmed.checked,
      createdAt: prior?.createdAt || new Date().toISOString(), updatedAt: new Date().toISOString()
    };
    if (record.status === 'published' && !record.authorityConfirmed) {
      $('#property-form-feedback').textContent = 'Confirm written authority to represent this property before publishing.'; return;
    }
    if (record.status === 'published' && !record.imageUrl && !record.imageData) {
      $('#property-form-feedback').textContent = 'Add a genuine property image before publishing.'; return;
    }
    const next = prior ? properties.map(item => item.id === id ? record : item) : [record, ...properties];
    if (!safeWrite(KEYS.properties, next)) { $('#property-form-feedback').textContent = 'The browser could not save this record. Reduce image size or storage usage.'; return; }
    dialog.close(); updateCounts(); renderProperties(); toast(prior ? 'Property updated.' : 'Property saved as a local prototype record.');
  }

  propertyForm.elements.imageFile.addEventListener('change', event => {
    const file = event.target.files?.[0]; if (!file) return;
    if (!file.type.startsWith('image/')) { toast('Please choose an image file.'); event.target.value = ''; return; }
    if (file.size > 1024 * 1024) { toast('Choose an image smaller than 1 MB for this local prototype.'); event.target.value = ''; return; }
    const reader = new FileReader();
    reader.onload = () => { propertyForm.dataset.imageData = String(reader.result); toast('Temporary image preview loaded.'); };
    reader.onerror = () => toast('Unable to read this image.');
    reader.readAsDataURL(file);
  });

  document.addEventListener('click', event => {
    const side = event.target.closest('[data-view]'); if (side) switchView(side.dataset.view);
    const go = event.target.closest('[data-go]'); if (go) switchView(go.dataset.go);
    const edit = event.target.closest('[data-edit]'); if (edit) { const item = safeRead(KEYS.properties).find(x => x.id === edit.dataset.edit); if (item) openPropertyDialog(item); }
    const remove = event.target.closest('[data-delete]'); if (remove) {
      if (!confirm('Delete this local prototype property record?')) return;
      safeWrite(KEYS.properties, safeRead(KEYS.properties).filter(x => x.id !== remove.dataset.delete)); updateCounts(); renderProperties(); toast('Property record deleted from this browser.');
    }
  });
  document.addEventListener('change', event => {
    const selector = event.target.closest('[data-lead-status]'); if (!selector) return;
    const type = selector.dataset.leadType; const entries = safeRead(KEYS[type]);
    const index = entries.findIndex(item => item.createdAt === selector.dataset.leadStatus);
    if (index >= 0) { entries[index].status = selector.value; safeWrite(KEYS[type], entries); updateCounts(); renderLeads(type, type === 'buyers' ? 'buyer-lead-list' : 'seller-lead-list'); toast('Enquiry status updated.'); }
  });
  $('#new-property-button').addEventListener('click', () => openPropertyDialog());
  $('#close-property-dialog').addEventListener('click', () => dialog.close());
  $('#cancel-property').addEventListener('click', () => dialog.close());
  propertyForm.addEventListener('submit', saveProperty);
  $('#property-search').addEventListener('input', renderProperties);
  $('#property-status-filter').addEventListener('change', renderProperties);
  updateCounts(); switchView('overview');
})();
