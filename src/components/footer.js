import { svgIcon } from '../icons.js';

export function createFooter() {
  const footer = document.createElement('footer');
  footer.className = 'site-footer';

  const teamMembers = [
    { name: 'Angad', email: 'angad@chitkara.edu.in', phone: '+91 98765 01001' },
    { name: 'Manish', email: 'manish@chitkara.edu.in', phone: '+91 98765 01002' },
    { name: 'Neeraj', email: 'neeraj@chitkara.edu.in', phone: '+91 98765 01003' },
    { name: 'Pranav', email: 'pranav@chitkara.edu.in', phone: '+91 98765 01004' },
  ];

  footer.innerHTML = `
    <div class="footer-top">
      <div class="footer-container">
        <div class="footer-col brand-col">
          <div class="footer-logo">
            ${svgIcon('plane', { className: 'logo-icon', size: 20 })}
            <span>FlyEasy</span>
          </div>
          <p class="footer-tagline">
            FlyEasy is an interactive flight booking application created by Chitkara University • CSE 2nd Year students for their Web Development course project.
          </p>
        </div>

        <div class="footer-col">
          <h4>Quick Links</h4>
          <ul>
            <li><a href="/">Home</a></li>
            <li><a href="/book">Search &amp; Book Flight</a></li>
            <li><a href="/bookings">My Bookings</a></li>
          </ul>
        </div>

        <div class="footer-col team-col">
          <h4>Project Creators</h4>
          <div class="team-grid">
            ${teamMembers.map((member) => `
              <div class="team-member-item">
                <div class="member-name">
                  ${svgIcon('user', { className: 'member-icon', size: 13 })}
                  <strong>${member.name}</strong>
                </div>
                <div class="member-contact">
                  <span>${svgIcon('mail', { size: 11 })} ${member.email}</span>
                  <span>${svgIcon('phone', { size: 11 })} ${member.phone}</span>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="footer-col">
          <h4>Syllabus Topics</h4>
          <div class="tags-cloud">
            <span class="topic-tag">HTML5 Semantics</span>
            <span class="topic-tag">CSS Flexbox &amp; Grid</span>
            <span class="topic-tag">ES6+ JS</span>
            <span class="topic-tag">DOM Manipulation</span>
            <span class="topic-tag">History API</span>
            <span class="topic-tag">LocalStorage</span>
          </div>
        </div>
      </div>
    </div>

    <div class="footer-bottom">
      <div class="footer-container bottom-wrap">
        <p>© 2026 FlyEasy Airlines. Built by CS Second Year Students of Chitkara University.</p>
        <p class="crafted-with">
          Crafted with HTML5, Vanilla JavaScript &amp; Modern CSS3
        </p>
      </div>
    </div>
  `;

  return footer;
}
