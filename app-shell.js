// app-shell.js
(function(){
  function el(tag, attrs, ...children){
    const elem = document.createElement(tag);
    if (attrs){
      for (const k in attrs){
        if (k === 'class') elem.className = attrs[k];
        else if (k === 'style') elem.setAttribute('style', attrs[k]);
        else if (k.startsWith('on')) elem.addEventListener(k.substring(2).toLowerCase(), attrs[k]);
        else elem.setAttribute(k, attrs[k]);
      }
    }
    children.flat().filter(c => c != null).forEach(c => {
      if (typeof c === 'string') elem.appendChild(document.createTextNode(c));
      else elem.appendChild(c);
    });
    return elem;
  }

  function qs(param){
    const params = new URLSearchParams(window.location.search);
    return params.get(param);
  }

  let currentUser = null;

  async function requireAuth(){
    const { data: { session } } = await window.sb.auth.getSession();
    if (!session){
      window.location.href = "login.html";
      return null;
    }
    
    // Check document signatures
    const { data: signatures } = await window.sb
      .from('user_signatures')
      .select('document_type')
      .eq('user_email', session.user.email);
    
    const signedNDA = signatures?.some(s => s.document_type === 'NDA');
    const signedContract = signatures?.some(s => s.document_type === 'Contract');
    
    if (!signedNDA || !signedContract) {
      window.location.href = "onboarding.html";
      return null;
    }
    
    // Load user with role info
    const userEmail = session.user.email;
    const { data: userData } = await window.sb
      .from('users')
      .select('*, roles(id, name, department_id, departments(name))')
      .eq('email', userEmail)
      .maybeSingle();
    
    currentUser = {
      email: userEmail,
      name: userData?.name || 'User',
      role: userData?.roles?.name || 'Employee',
      role_id: userData?.role_id,
      roleData: userData?.roles
    };
    
    return currentUser;
  }

  async function renderShell(opts){
    const title = (opts && opts.title) ? opts.title : "";
    const root = document.getElementById("app");
    root.innerHTML = "";

    // Load branding
    const { data: brandData } = await window.sb
      .from('settings')
      .select('value')
      .eq('key', 'branding')
      .maybeSingle();
    
    const branding = brandData?.value || {};
    const companyName = branding.company_name || 'SOP Portal';

    // Build sidebar
    const sidebar = el("div", {class: "sidebar"},
      el("div", {class: "brand"},
        el("div", {class: "name"}, companyName),
        el("div", {class: "sub"}, "Internal Portal")
      ),
      el("div", {class: "nav"},
        el("div", {class: "nav-section"},
          el("a", {href: "company.html#company-overview", "data-page": "company.html"}, 
            el("span", {class: "icon"}, "🏢"), "Company Overview"),
          el("a", {href: "company.html#org-chart", "data-page": "company.html"}, 
            el("span", {class: "icon"}, "🧭"), "Org Chart"),
          el("a", {href: "company.html#mission-vision", "data-page": "company.html"}, 
            el("span", {class: "icon"}, "🎯"), "Mission & Vision")
        ),
        el("div", {class: "nav-divider"}),
        el("div", {class: "nav-section"},
          el("a", {href: "my-department.html", "data-page": "my-department.html"}, 
            el("span", {class: "icon"}, "📁"), "My Department"),
          el("a", {href: "admin.html", "data-page": "admin.html"}, 
            el("span", {class: "icon"}, "⚙️"), "Admin")
        )
      ),
      el("div", {class: "user-info"},
        el("div", {class: "user-avatar"}, (currentUser?.name || 'U')[0].toUpperCase()),
        el("div", {class: "user-details"},
          el("div", {class: "user-name"}, currentUser?.name || 'User'),
          el("div", {class: "user-role"}, currentUser?.role || 'Employee')
        )
      )
    );

    // Build main area
    const main = el("div", {class: "main"},
      el("div", {class: "header"},
        el("div", {class: "title"}, title),
        el("div", {class: "meta"},
          el("button", {class: "btn ghost", id: "btnSignOut"}, "Sign out")
        )
      ),
      el("div", {id: "page"}, "")
    );

    root.appendChild(sidebar);
    root.appendChild(main);

    // Set active nav
    const currentPage = window.location.pathname.split('/').pop();
    sidebar.querySelectorAll('[data-page]').forEach(a => {
      const page = a.getAttribute('data-page');
      if (page === currentPage) {
        a.classList.add('active');
      }
    });

    // Sign out handler
    document.getElementById("btnSignOut").onclick = async () => {
      await window.sb.auth.signOut();
      window.location.href = "login.html";
    };

    return document.getElementById("page");
  }

  window.AppShell = { el, qs, renderShell, requireAuth, currentUser };
})();
