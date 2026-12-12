import { Link } from 'react-router';
import Icon from '../components/icons/Icon.jsx';
import { TEAM_MEMBERS, SYLLABUS_TOPICS } from '../data/siteContent.js';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-top">
        <div className="footer-container">
          <div className="footer-col brand-col">
            <div className="footer-logo">
              <Icon name="plane" className="logo-icon" size={20} />
              <span>FlyEasy</span>
            </div>
            <p className="footer-tagline">
              FlyEasy is an interactive flight booking application created by Chitkara University •
              CSE 2nd Year students for their Web Development course project.
            </p>
          </div>

          <div className="footer-col">
            <h4>Quick Links</h4>
            <ul>
              <li>
                <Link to="/">Home</Link>
              </li>
              <li>
                <Link to="/book">Search &amp; Book Flight</Link>
              </li>
              <li>
                <Link to="/bookings">My Bookings</Link>
              </li>
            </ul>
          </div>

          <div className="footer-col team-col">
            <h4>Project Creators</h4>
            <div className="team-grid">
              {TEAM_MEMBERS.map((member) => (
                <div className="team-member-item" key={member.email}>
                  <div className="member-name">
                    <Icon name="user" className="member-icon" size={13} />
                    <strong>{member.name}</strong>
                  </div>
                  <div className="member-contact">
                    <span>
                      <Icon name="mail" size={11} /> {member.email}
                    </span>
                    <span>
                      <Icon name="phone" size={11} /> {member.phone}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="footer-col">
            <h4>Syllabus Topics</h4>
            <div className="tags-cloud">
              {SYLLABUS_TOPICS.map((topic) => (
                <span className="topic-tag" key={topic}>
                  {topic}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="footer-bottom">
        <div className="footer-container bottom-wrap">
          <p>© 2026 FlyEasy Airlines. Built by CS Second Year Students of Chitkara University.</p>
          <p className="crafted-with">Crafted with HTML5, Vanilla JavaScript &amp; Modern CSS3</p>
        </div>
      </div>
    </footer>
  );
}

export default Footer;
