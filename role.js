// role.js
(async function(){
  const u = await AppShell.requireAuth();
  if (!u) return;

  const roleId = AppShell.qs('role_id');
  if (!roleId) {
    window.location.href = 'company.html';
    return;
  }

  // Load role data
  const { data: role, error } = await window.sb
    .from('roles')
    .select('*, departments(name)')
    .eq('id', roleId)
    .single();

  if (error || !role) {
    window.location.href = 'company.html';
    return;
  }

  const page = await AppShell.renderShell({ title: role.name });

  // Load role hub content
  const { data: hubData } = await window.sb
    .from('role_hubs')
    .select('content')
    .eq('role_id', roleId)
    .maybeSingle();

  const hubContent = hubData?.content || {};

  // Create section
  const section = AppShell.el("div", {class: "section"});

  section.innerHTML = `
    <div class="section-header">
      <div class="section-title">${Utils.escapeHtml(role.name)}</div>
      <div class="section-subtitle">${role.departments?.name || 'No department'}</div>
    </div>

    <div class="section-content">
      <div class="tabs">
        <button class="tab active" data-tab="overview">Overview</button>
        <button class="tab" data-tab="responsibilities">Responsibilities</button>
        <button class="tab" data-tab="kpis">KPIs</button>
        <button class="tab" data-tab="tools">Tools</button>
        <button class="tab" data-tab="sops">SOPs</button>
        <button class="tab" data-tab="documents">Documents</button>
      </div>

      <div class="tab-content active" id="tab-overview">
        <div class="content">
          ${hubContent.overview?.text || '<p class="placeholder">No overview available yet. Contact admin to add role description.</p>'}
        </div>
      </div>

      <div class="tab-content" id="tab-responsibilities">
        <div class="content">
          ${hubContent.responsibilities?.text || '<p class="placeholder">No responsibilities listed yet. Contact admin to add role responsibilities.</p>'}
        </div>
      </div>

      <div class="tab-content" id="tab-kpis">
        <div class="content">
          ${hubContent.kpis?.text || '<p class="placeholder">No KPIs defined yet. Contact admin to add key performance indicators for this role.</p>'}
        </div>
      </div>

      <div class="tab-content" id="tab-tools">
        <div class="content">
          ${hubContent.tools?.text || '<p class="placeholder">No tools listed yet. Contact admin to add tools and systems used by this role.</p>'}
        </div>
      </div>

      <div class="tab-content" id="tab-sops">
        <div id="sops-list">
          <p>Loading SOPs...</p>
        </div>
      </div>

      <div class="tab-content" id="tab-documents">
        <div id="documents-list">
          <p>Loading your signed documents...</p>
        </div>
      </div>
    </div>
  `;

  page.appendChild(section);

  // Tab switching
  section.querySelectorAll('.tab').forEach(tab => {
    tab.onclick = () => {
      section.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      section.querySelectorAll('.tab-content').forEach(t => t.classList.remove('active'));
      
      tab.classList.add('active');
      const tabId = tab.getAttribute('data-tab');
      document.getElementById(`tab-${tabId}`).classList.add('active');
      
      // Load SOPs or documents when those tabs are clicked
      if (tabId === 'sops') {
        loadSOPs();
      } else if (tabId === 'documents') {
        loadDocuments();
      }
    };
  });

  // Load SOPs
  async function loadSOPs() {
    const sopsList = document.getElementById('sops-list');
    
    const { data: sops, error } = await window.sb
      .from('sop_pages')
      .select('id, title, status, updated_at')
      .eq('role_id', roleId)
      .eq('status', 'published')
      .order('updated_at', { ascending: false });

    if (error) {
      sopsList.innerHTML = `<div class="error">${error.message}</div>`;
      return;
    }

    if (!sops || sops.length === 0) {
      sopsList.innerHTML = '<p class="placeholder">No SOPs available yet for this role.</p>';
      return;
    }

    sopsList.innerHTML = '';
    sops.forEach(sop => {
      const sopCard = AppShell.el("a", {
        href: `sop-page.html?id=${sop.id}`,
        style: `
          display: block;
          padding: 16px;
          border: 1px solid var(--border);
          border-radius: 8px;
          margin-bottom: 12px;
          text-decoration: none;
          color: var(--text);
          transition: all 0.15s;
        `
      });

      sopCard.onmouseover = () => {
        sopCard.style.borderColor = 'var(--accent)';
        sopCard.style.backgroundColor = 'var(--bg-secondary)';
      };
      sopCard.onmouseout = () => {
        sopCard.style.borderColor = 'var(--border)';
        sopCard.style.backgroundColor = 'var(--bg)';
      };

      sopCard.innerHTML = `
        <div style="font-weight: 600; margin-bottom: 4px;">${Utils.escapeHtml(sop.title)}</div>
        <div class="small">Last updated: ${Utils.formatDate(sop.updated_at)}</div>
      `;

      sopsList.appendChild(sopCard);
    });
  }

  // Load Documents (NDA + Contract)
  async function loadDocuments() {
    const docsList = document.getElementById('documents-list');
    
    const { data: signatures, error } = await window.sb
      .from('user_signatures')
      .select('*')
      .eq('user_email', u.email)
      .order('signed_at', { ascending: false });

    if (error) {
      docsList.innerHTML = `<div class="error">${error.message}</div>`;
      return;
    }

    if (!signatures || signatures.length === 0) {
      docsList.innerHTML = '<p class="placeholder">No signed documents found.</p>';
      return;
    }

    docsList.innerHTML = '';
    
    signatures.forEach(sig => {
      const docCard = AppShell.el("div", {
        style: `
          padding: 20px;
          border: 1px solid var(--border);
          border-radius: 8px;
          margin-bottom: 16px;
        `
      });

      const title = AppShell.el("h3", {style: "font-size: 16px; font-weight: 600; margin-bottom: 8px;"});
      title.textContent = sig.document_type === 'NDA' ? '📄 Non-Disclosure Agreement' : '📝 Employment Contract';
      docCard.appendChild(title);

      const info = AppShell.el("div", {class: "small", style: "margin-bottom: 12px;"});
      info.innerHTML = `
        <div>Signed on: ${Utils.formatDate(sig.signed_at)}</div>
        <div>IP Address: ${sig.ip_address || 'Unknown'}</div>
      `;
      docCard.appendChild(info);

      const viewBtn = AppShell.el("button", {class: "btn"});
      viewBtn.textContent = 'View Signature';
      viewBtn.onclick = () => {
        const modal = AppShell.el("div", {
          style: `
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0,0,0,0.5);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
          `
        });

        const modalContent = AppShell.el("div", {
          style: `
            background: white;
            border-radius: 12px;
            padding: 24px;
            max-width: 600px;
            width: 90%;
          `
        });

        modalContent.innerHTML = `
          <h3 style="margin-bottom: 16px;">${sig.document_type} Signature</h3>
          <img src="${sig.signature_data}" style="border: 1px solid var(--border); border-radius: 8px; width: 100%;" />
          <div style="margin-top: 16px; display: flex; justify-content: flex-end;">
            <button class="btn" id="closeModal">Close</button>
          </div>
        `;

        modal.appendChild(modalContent);
        document.body.appendChild(modal);

        modal.querySelector('#closeModal').onclick = () => {
          document.body.removeChild(modal);
        };

        modal.onclick = (e) => {
          if (e.target === modal) {
            document.body.removeChild(modal);
          }
        };
      };

      docCard.appendChild(viewBtn);
      docsList.appendChild(docCard);
    });
  }
})();
