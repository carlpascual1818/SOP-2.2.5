// my-department.js
(async function(){
  const u = await AppShell.requireAuth();
  if (!u) return;

  const page = await AppShell.renderShell({ title: "My Department" });

  const section = AppShell.el("div", {class: "section"});
  
  // CEO and COO see everything
  const isCEOorCOO = u.role === 'CEO' || u.role === 'COO';
  
  // Load departments
  const { data: departments, error: deptError } = await window.sb
    .from('departments')
    .select('id, name, sort_order')
    .order('sort_order');

  if (deptError) {
    section.innerHTML = `<div class="error">${deptError.message}</div>`;
    page.appendChild(section);
    return;
  }

  // Filter departments based on role
  let visibleDepts = [];
  
  if (isCEOorCOO) {
    visibleDepts = departments;
  } else if (u.role === 'CFO') {
    visibleDepts = departments.filter(d => d.name === 'Finance');
  } else if (u.role === 'Operations Manager') {
    visibleDepts = departments.filter(d => 
      d.name !== 'Finance' && d.name !== 'Leadership'
    );
  } else if (u.roleData?.department_id) {
    visibleDepts = departments.filter(d => d.id === u.roleData.department_id);
  }

  section.innerHTML = `
    <div class="section-header">
      <div class="section-title">My Department${visibleDepts.length > 1 ? 's' : ''}</div>
      <div class="section-subtitle">${
        isCEOorCOO ? 'All departments (CEO/COO access)' :
        u.role === 'Operations Manager' ? 'Operations departments' :
        u.role === 'CFO' ? 'Finance department' :
        'Your department'
      }</div>
    </div>
    <div class="section-content">
      <div id="dept-list"></div>
    </div>
  `;
  
  page.appendChild(section);

  const deptList = document.getElementById('dept-list');

  if (visibleDepts.length === 0) {
    deptList.innerHTML = '<p class="small">No departments assigned to your role.</p>';
    return;
  }

  // Load roles for each department
  for (const dept of visibleDepts) {
    const { data: roles } = await window.sb
      .from('roles')
      .select('id, name, slug')
      .eq('department_id', dept.id)
      .eq('is_active', true)
      .order('sort_order');

    const deptCard = AppShell.el("div", {
      style: "margin-bottom: 32px; padding-bottom: 32px; border-bottom: 1px solid var(--border)"
    });

    const header = AppShell.el("h2", {style: "font-size: 20px; font-weight: 600; margin-bottom: 16px"});
    header.textContent = `📁 ${dept.name}`;
    deptCard.appendChild(header);

    if (!roles || roles.length === 0) {
      const empty = AppShell.el("p", {class: "small"});
      empty.textContent = "No roles in this department yet.";
      deptCard.appendChild(empty);
    } else {
      const rolesGrid = AppShell.el("div", {
        style: "display: grid; gap: 12px"
      });

      roles.forEach(role => {
        const roleCard = AppShell.el("a", {
          href: `role.html?role_id=${role.id}`,
          style: `
            display: flex;
            align-items: center;
            padding: 16px;
            border: 1px solid var(--border);
            border-radius: 10px;
            text-decoration: none;
            color: var(--text);
            transition: all 0.15s;
            background: var(--bg);
          `
        });

        roleCard.onmouseover = () => {
          roleCard.style.borderColor = 'var(--accent)';
          roleCard.style.boxShadow = '0 4px 12px rgba(59, 130, 246, 0.12)';
          roleCard.style.transform = 'translateY(-2px)';
        };
        
        roleCard.onmouseout = () => {
          roleCard.style.borderColor = 'var(--border)';
          roleCard.style.boxShadow = 'none';
          roleCard.style.transform = 'translateY(0)';
        };

        const roleIcon = AppShell.el("div", {
          style: `
            width: 44px;
            height: 44px;
            border-radius: 8px;
            background: var(--bg-secondary);
            display: flex;
            align-items: center;
            justify-content: center;
            margin-right: 16px;
            font-size: 20px;
          `
        });
        roleIcon.textContent = '👤';

        const roleContent = AppShell.el("div", {style: "flex: 1"});
        const roleName = AppShell.el("div", {
          style: "font-weight: 600; font-size: 15px; color: var(--text)"
        });
        roleName.textContent = role.name;

        roleContent.appendChild(roleName);
        roleCard.appendChild(roleIcon);
        roleCard.appendChild(roleContent);
        rolesGrid.appendChild(roleCard);
      });

      deptCard.appendChild(rolesGrid);
    }

    deptList.appendChild(deptCard);
  }
})();
