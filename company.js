// company.js
(async function(){
  const u = await AppShell.requireAuth();
  if (!u) return;

  const page = await AppShell.renderShell({ title: "Company Overview" });

  // ========== SECTION 1: COMPANY OVERVIEW ==========
  const companySection = AppShell.el("div", {
    class: "section",
    id: "company-overview"
  });

  // Load company overview content
  const { data: companyData } = await window.sb
    .from('sop_content')
    .select('content')
    .eq('section', 'company')
    .maybeSingle();

  const companyText = companyData?.content?.text || `Company overview

What we do
We build and run e-commerce offers with a simple loop:
- Find a clear customer pain
- Build a focused offer and funnel
- Test ads fast, scale winners
- Support customers well and protect cashflow
- Document the work so it is repeatable

How we work
- Written SOPs over memory
- One owner per process
- Daily checks, weekly scorecard
- Fix root cause, not symptoms
- Clear handoffs between teams`;

  companySection.innerHTML = `
    <div class="section-header">
      <div class="section-title">Company Overview</div>
      <div class="section-subtitle">What we do and how we work</div>
    </div>
    <div class="section-content content">
      ${formatContent(companyText)}
    </div>
  `;
  page.appendChild(companySection);

  // ========== SECTION 2: ORG CHART ==========
  const orgSection = AppShell.el("div", {
    class: "section",
    id: "org-chart"
  });

  orgSection.innerHTML = `
    <div class="section-header">
      <div class="section-title">Organization Chart</div>
      <div class="section-subtitle">Our team structure and hierarchy</div>
    </div>
    <div class="section-content">
      <div id="org-tree" class="org-tree"></div>
      <div id="org-msg"></div>
    </div>
  `;
  page.appendChild(orgSection);

  // Load and render org chart
  await renderOrgChart();

  // ========== SECTION 3: MISSION & VISION ==========
  const missionSection = AppShell.el("div", {
    class: "section",
    id: "mission-vision"
  });

  // Load settings for mission/vision
  const { data: settingsData } = await window.sb
    .from('settings')
    .select('value')
    .eq('key', 'company_overview')
    .maybeSingle();

  const overview = settingsData?.value || {};
  const mission = overview.mission || 'To deliver exceptional value through systematic, scalable operations and innovative e-commerce solutions.';
  const vision = overview.vision || 'In 3-5 years, we will operate multiple successful brands with fully autonomous operations and a world-class team.';

  missionSection.innerHTML = `
    <div class="section-header">
      <div class="section-title">Mission & Vision</div>
      <div class="section-subtitle">Our purpose and future direction</div>
    </div>
    <div class="section-content content">
      <h2>🎯 Our Mission</h2>
      <p>${Utils.escapeHtml(mission)}</p>
      
      <h2>🚀 Our Vision</h2>
      <p>${Utils.escapeHtml(vision)}</p>
    </div>
  `;
  page.appendChild(missionSection);

  // ========== HELPERS ==========
  function formatContent(text){
    const lines = text.split('\n');
    let html = '';
    let inList = false;

    lines.forEach(line => {
      line = line.trim();
      if (!line) {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        return;
      }

      // Check if it's a list item
      if (line.match(/^[-•\*]\s/) || line.match(/^\d+[\.)]\s/)) {
        if (!inList) {
          html += '<ul>';
          inList = true;
        }
        const content = line.replace(/^[-•\*]\s/, '').replace(/^\d+[\.)]\s/, '');
        html += `<li>${Utils.escapeHtml(content)}</li>`;
      }
      // Check if it's a heading (short line, no punctuation)
      else if (line.length < 50 && !line.match(/[.!?]$/)) {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        html += `<h2>${Utils.escapeHtml(line)}</h2>`;
      }
      // Regular paragraph
      else {
        if (inList) {
          html += '</ul>';
          inList = false;
        }
        html += `<p>${Utils.escapeHtml(line)}</p>`;
      }
    });

    if (inList) {
      html += '</ul>';
    }

    return html;
  }

  async function renderOrgChart(){
    const msg = document.getElementById("org-msg");
    const tree = document.getElementById("org-tree");

    try {
      // Load roles
      const { data: roles, error: rolesError } = await window.sb
        .from("roles")
        .select("id, name, parent_role_id, sort_order, departments(name)")
        .eq("is_active", true)
        .order("sort_order", {ascending: true});

      if (rolesError) throw rolesError;

      // Load users
      const { data: users } = await window.sb
        .from("users")
        .select("id, name, role_id");

      // Count users per role
      const userCount = {};
      (users || []).forEach(user => {
        if (user.role_id) {
          userCount[user.role_id] = (userCount[user.role_id] || 0) + 1;
        }
      });

      // Build tree structure
      const rolesMap = {};
      const rootRoles = [];

      roles.forEach(role => {
        rolesMap[role.id] = {
          ...role,
          children: [],
          userCount: userCount[role.id] || 0
        };
      });

      roles.forEach(role => {
        if (role.parent_role_id && rolesMap[role.parent_role_id]) {
          rolesMap[role.parent_role_id].children.push(rolesMap[role.id]);
        } else {
          rootRoles.push(rolesMap[role.id]);
        }
      });

      // Render simplified tree with indentation
      function renderNode(node, level = 0){
        const container = AppShell.el("div", {
          class: "org-node",
          style: `margin-left: ${level * 40}px; margin-bottom: 12px;`
        });

        const card = AppShell.el("div", {
          class: `org-card ${level === 0 ? 'level-0' : ''}`
        });

        const nameEl = AppShell.el("div", {class: "org-card-name"});
        nameEl.textContent = node.name;
        card.appendChild(nameEl);

        if (node.departments?.name) {
          const metaEl = AppShell.el("div", {class: "org-card-meta"});
          metaEl.textContent = node.departments.name;
          card.appendChild(metaEl);
        }

        const peopleEl = AppShell.el("div", {class: "org-card-people"});
        peopleEl.textContent = node.userCount > 0 
          ? `${node.userCount} ${node.userCount === 1 ? 'person' : 'people'}` 
          : 'No one assigned';
        card.appendChild(peopleEl);

        container.appendChild(card);

        // Render children recursively
        if (node.children && node.children.length > 0) {
          node.children.forEach(child => {
            container.appendChild(renderNode(child, level + 1));
          });
        }

        return container;
      }

      tree.innerHTML = '';
      if (rootRoles.length === 0) {
        tree.innerHTML = '<p class="small">No roles found yet. Go to Admin to create roles.</p>';
      } else {
        rootRoles.forEach(root => {
          tree.appendChild(renderNode(root, 0));
        });
      }

    } catch (error) {
      msg.className = "error";
      msg.textContent = error.message;
      console.error('Org chart error:', error);
    }
  }
})();
