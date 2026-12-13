import React, { useState } from 'react';
import { sendEmailViaBrevo } from '../utils/sendEmail';
import './Contact.css';

function Contact({ setPage, onSubmitted }) {
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    subject: '',
    message: ''
  });
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    setErrorMessage('');

    try {
      const result = await sendEmailViaBrevo({
        type: 'contact',
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        purpose: form.subject.trim(),
        message: form.message.trim()
      });

      if (result.ok) {
        setStatus('sent');
        if (onSubmitted) {
          onSubmitted({ fullName: form.fullName, email: form.email, purpose: form.subject });
        } else if (setPage) {
          setPage('thank-you');
        }
      } else {
        setErrorMessage(
          result.error || 'Something went wrong and your message could not be sent. Please try again.'
        );
        setStatus('error');
      }
    } catch (err) {
      setErrorMessage('Network error: could not reach the mail server. Please try again.');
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
            {status === 'error' && (
              <div style={{background: '#fef2f2', border: '1px solid #fecaca', color: '#b91c1c', fontSize: '14px', padding: '12px 16px', borderRadius: '8px', marginBottom: '20px'}}>
                {errorMessage || 'Something went wrong and your message could not be sent. Please try again.'}
              </div>
            )}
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
