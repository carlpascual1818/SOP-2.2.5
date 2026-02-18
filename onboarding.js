// onboarding.js
(async function(){
  const { data: { session } } = await window.sb.auth.getSession();
  if (!session) {
    window.location.href = "login.html";
    return;
  }

  const app = document.getElementById('app');
  let currentStep = 1;
  let ndaSignature = null;
  let contractSignature = null;

  // Check what's already signed
  const { data: existingSignatures } = await window.sb
    .from('user_signatures')
    .select('document_type')
    .eq('user_email', session.user.email);

  const signedNDA = existingSignatures?.some(s => s.document_type === 'NDA');
  const signedContract = existingSignatures?.some(s => s.document_type === 'Contract');

  if (signedNDA && signedContract) {
    window.location.href = "company.html";
    return;
  }

  function render() {
    app.innerHTML = '';
    
    const container = document.createElement('div');
    container.className = 'welcome-container';
    container.style.maxWidth = '800px';
    container.style.padding = '40px';

    if (currentStep === 1) {
      container.innerHTML = `
        <h1 class="welcome-title">Welcome to Asteral Global! 🎉</h1>
        <p class="welcome-subtitle" style="margin-bottom: 40px;">
          Before you can access the portal, we need you to review and sign two important documents.
        </p>
        
        <div class="card" style="text-align: left;">
          <h2 style="font-size: 18px; font-weight: 600; margin-bottom: 16px;">What you'll need to sign:</h2>
          <ul style="margin-left: 24px; line-height: 2;">
            <li><strong>Non-Disclosure Agreement (NDA)</strong> - Protects company confidential information</li>
            <li><strong>Employment Contract</strong> - Outlines your role, responsibilities, and terms</li>
          </ul>
          <p style="margin-top: 20px; color: var(--text-secondary);">
            This should only take a few minutes. You'll be able to view these documents anytime from your profile.
          </p>
        </div>
        
        <button class="btn primary" id="btnStart" style="margin-top: 24px; padding: 14px 32px;">
          Get Started
        </button>
      `;
      
      container.querySelector('#btnStart').onclick = () => {
        currentStep = 2;
        render();
      };
    }
    
    else if (currentStep === 2) {
      container.innerHTML = `
        <h1 class="welcome-title">Non-Disclosure Agreement</h1>
        <p class="welcome-subtitle">Please review and sign below</p>
        
        <div class="card" style="text-align: left; max-height: 400px; overflow-y: auto; margin-bottom: 24px;">
          <h2 style="font-size: 16px; font-weight: 600; margin-bottom: 12px;">NON-DISCLOSURE AGREEMENT</h2>
          
          <p style="margin-bottom: 12px;">This Non-Disclosure Agreement (the "Agreement") is entered into by and between Asteral Global ("Company") and the undersigned ("Employee").</p>
          
          <h3 style="font-size: 14px; font-weight: 600; margin: 16px 0 8px 0;">1. Confidential Information</h3>
          <p style="margin-bottom: 12px;">Employee acknowledges that during employment, they will have access to confidential information including but not limited to: business strategies, customer data, financial information, product details, and operational procedures.</p>
          
          <h3 style="font-size: 14px; font-weight: 600; margin: 16px 0 8px 0;">2. Obligations</h3>
          <p style="margin-bottom: 12px;">Employee agrees to:</p>
          <ul style="margin-left: 24px; margin-bottom: 12px;">
            <li>Keep all confidential information strictly confidential</li>
            <li>Not disclose any confidential information to third parties</li>
            <li>Use confidential information solely for work purposes</li>
            <li>Return all company materials upon termination</li>
          </ul>
          
          <h3 style="font-size: 14px; font-weight: 600; margin: 16px 0 8px 0;">3. Term</h3>
          <p style="margin-bottom: 12px;">This agreement remains in effect during employment and for 2 years following termination.</p>
        </div>
        
        <div class="card">
          <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 16px;">Sign Below</h3>
          <canvas id="ndaCanvas" class="signature-pad" width="600" height="200"></canvas>
          <div style="margin-top: 12px; display: flex; gap: 12px;">
            <button class="btn" id="btnClearNDA">Clear</button>
            <button class="btn primary" id="btnSignNDA" style="margin-left: auto;">Sign & Continue</button>
          </div>
          <div id="ndaMsg"></div>
        </div>
      `;
      
      // Append first, THEN get canvas
      app.appendChild(container);
      
      const canvas = document.getElementById('ndaCanvas');
      const signaturePad = new SignaturePad(canvas);
      
      document.getElementById('btnClearNDA').onclick = () => signaturePad.clear();
      
      document.getElementById('btnSignNDA').onclick = async () => {
        if (signaturePad.isEmpty()) {
          document.getElementById('ndaMsg').className = 'error';
          document.getElementById('ndaMsg').textContent = 'Please sign before continuing';
          return;
        }
        
        ndaSignature = signaturePad.toDataURL();
        currentStep = 3;
        render();
      };
      
      return; // Don't append again at the end
    }
    
    else if (currentStep === 3) {
      container.innerHTML = `
        <h1 class="welcome-title">Employment Contract</h1>
        <p class="welcome-subtitle">Please review and sign below</p>
        
        <div class="card" style="text-align: left; max-height: 400px; overflow-y: auto; margin-bottom: 24px;">
          <h2 style="font-size: 16px; font-weight: 600; margin-bottom: 12px;">EMPLOYMENT CONTRACT</h2>
          
          <p style="margin-bottom: 12px;">This Employment Contract (the "Contract") is between Asteral Global ("Employer") and the undersigned ("Employee").</p>
          
          <h3 style="font-size: 14px; font-weight: 600; margin: 16px 0 8px 0;">1. Position</h3>
          <p style="margin-bottom: 12px;">Employee is hired for the position as specified in the offer letter, reporting to their designated manager.</p>
          
          <h3 style="font-size: 14px; font-weight: 600; margin: 16px 0 8px 0;">2. Responsibilities</h3>
          <p style="margin-bottom: 12px;">Employee agrees to:</p>
          <ul style="margin-left: 24px; margin-bottom: 12px;">
            <li>Perform duties as outlined in their role description</li>
            <li>Follow company policies and procedures</li>
            <li>Maintain professional standards</li>
            <li>Comply with all applicable laws and regulations</li>
          </ul>
          
          <h3 style="font-size: 14px; font-weight: 600; margin: 16px 0 8px 0;">3. Compensation</h3>
          <p style="margin-bottom: 12px;">Compensation details as specified in the offer letter.</p>
          
          <h3 style="font-size: 14px; font-weight: 600; margin: 16px 0 8px 0;">4. Termination</h3>
          <p style="margin-bottom: 12px;">Employment may be terminated by either party with appropriate notice as per company policy.</p>
        </div>
        
        <div class="card">
          <h3 style="font-size: 16px; font-weight: 600; margin-bottom: 16px;">Sign Below</h3>
          <canvas id="contractCanvas" class="signature-pad" width="600" height="200"></canvas>
          <div style="margin-top: 12px; display: flex; gap: 12px;">
            <button class="btn" id="btnClearContract">Clear</button>
            <button class="btn primary" id="btnSignContract" style="margin-left: auto;">Sign & Complete</button>
          </div>
          <div id="contractMsg"></div>
        </div>
      `;
      
      // Append first, THEN get canvas
      app.appendChild(container);
      
      const canvas = document.getElementById('contractCanvas');
      const signaturePad = new SignaturePad(canvas);
      
      document.getElementById('btnClearContract').onclick = () => signaturePad.clear();
      
      document.getElementById('btnSignContract').onclick = async () => {
        if (signaturePad.isEmpty()) {
          document.getElementById('contractMsg').className = 'error';
          document.getElementById('contractMsg').textContent = 'Please sign before continuing';
          return;
        }
        
        contractSignature = signaturePad.toDataURL();
        
        // Save both signatures
        const btn = document.getElementById('btnSignContract');
        btn.disabled = true;
        btn.textContent = 'Saving...';
        
        try {
          // Save NDA signature
          await window.sb.from('user_signatures').insert({
            user_email: session.user.email,
            document_type: 'NDA',
            signature_data: ndaSignature,
            ip_address: await fetch('https://api.ipify.org?format=json').then(r => r.json()).then(d => d.ip).catch(() => 'unknown')
          });
          
          // Save Contract signature
          await window.sb.from('user_signatures').insert({
            user_email: session.user.email,
            document_type: 'Contract',
            signature_data: contractSignature,
            ip_address: await fetch('https://api.ipify.org?format=json').then(r => r.json()).then(d => d.ip).catch(() => 'unknown')
          });
          
          // Redirect to portal
          window.location.href = 'company.html';
          
        } catch (error) {
          document.getElementById('contractMsg').className = 'error';
          document.getElementById('contractMsg').textContent = error.message;
          btn.disabled = false;
          btn.textContent = 'Sign & Complete';
        }
      };
      
      return; // Don't append again at the end
    }
    
    // Only append for step 1 (welcome screen)
    if (currentStep === 1) {
      app.appendChild(container);
    }
  }  // Close render() function

  render();  // Call it to start
})();
