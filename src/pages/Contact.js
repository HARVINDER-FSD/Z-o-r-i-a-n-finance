import React, { useState } from 'react';
import './Contact.css';

const FORMSPREE_ENDPOINT =
  process.env.REACT_APP_FORMSPREE_ENDPOINT || 'https://formspree.io/f/xppqpkyj';

function Contact({ setPage, onSubmitted }) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    subject: '',
    message: ''
  });
  const [status, setStatus] = useState('idle');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');

    const payload = new FormData();
    payload.append('_subject', `Contact Message - ${form.subject || form.fullName || 'Website'}`);
    payload.append('Full Name', form.fullName || '-');
    payload.append('Email', form.email || '-');
    payload.append('Subject', form.subject || '-');
    payload.append('Message', form.message || '-');

    try {
      const response = await fetch(FORMSPREE_ENDPOINT, {
        method: 'POST',
        headers: { Accept: 'application/json' },
        body: payload
      });
      const result = await response.json();
      if (result.ok) {
        setStatus('sent');
        if (onSubmitted) {
          onSubmitted({ fullName: form.fullName, email: form.email, purpose: form.subject });
        } else if (setPage) {
          setPage('thank-you');
        }
      } else {
        setStatus('error');
      }
    } catch (err) {
      setStatus('error');
    }
  };

  return (
    <div className="contact-page">
      <section className="contact-hero">
        <div className="container">
          <h1>Get in Touch</h1>
          <p>Have questions? Our team is here to help 24/7.</p>
        </div>
      </section>

      <section className="contact-section">
        <div className="container">
          <div className="contact-grid grid-3">
            <div className="card" style={{textAlign: 'center'}}>
              <div style={{fontSize: '32px', marginBottom: '12px'}}>✉️</div>
              <h3 style={{color: '#111827', marginBottom: '8px'}}>Email</h3>
              <a href="mailto:quickadvancecash@gmail.com" style={{color: '#667eea', textDecoration: 'none'}}>
                quickadvancecash@gmail.com
              </a>
            </div>
            <div className="card" style={{textAlign: 'center'}}>
              <div style={{fontSize: '32px', marginBottom: '12px'}}>📞</div>
              <h3 style={{color: '#111827', marginBottom: '8px'}}>Phone</h3>
              <a href="tel:+1234567890" style={{color: '#667eea', textDecoration: 'none'}}>
                1-800-LOANS-NOW
              </a>
            </div>
            <div className="card" style={{textAlign: 'center'}}>
              <div style={{fontSize: '32px', marginBottom: '12px'}}>📍</div>
              <h3 style={{color: '#111827', marginBottom: '8px'}}>Office</h3>
              <p style={{color: '#6b7280', fontSize: '14px', margin: 0}}>
                8326 Jamieson Ave<br/>
                Northridge, CA 91325
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="contact-form-section">
        <div className="container">
          <div className="form-card card">
            <h2 style={{fontSize: '28px', marginBottom: '24px', color: '#111827'}}>Send us a Message</h2>
            <form onSubmit={handleSubmit}>
              <div className="contact-form-grid">
                <input name="fullName" type="text" placeholder="Your Name" value={form.fullName} onChange={handleChange} required />
                <input name="email" type="email" placeholder="Your Email" value={form.email} onChange={handleChange} required />
              </div>
              <input name="subject" type="text" placeholder="Subject" value={form.subject} onChange={handleChange} style={{marginBottom: '16px'}} />
              <textarea name="message" placeholder="Message" rows="6" value={form.message} onChange={handleChange} required style={{marginBottom: '16px', width: '100%', padding: '12px', border: '1px solid #e5e7eb', borderRadius: '8px', fontFamily: 'inherit'}} />
              <button type="submit" className="btn-primary" style={{width: '100%'}} disabled={status === 'sending'}>
                {status === 'sending' ? 'Sending...' : 'Send Message'}
              </button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

export default Contact;
