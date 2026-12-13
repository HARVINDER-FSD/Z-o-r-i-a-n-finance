import React, { useState } from 'react';
import { sendEmailViaBrevo } from '../utils/sendEmail';
import './Apply.css';

const LOAN_PURPOSES = [
  'Auto Loan',
  'Home Improvement',
  'Emergency Loan',
  'Debt Consolidation',
  'Personal Loan',
  'Other'
];

function Apply({ loanDraft, setPage, onSubmitted }) {
  // Home page calculator se aayi values pehle se fill ho jati hain,
  // agar nahi aayi ho to user manually bhi daal sakta hai.
  const [form, setForm] = useState({
    fullName: '',
    email: '',
    phone: '',
    bankName: '',
    fullAddress: '',
    pinCode: '',
    purpose: loanDraft?.purpose || '',
    amount: loanDraft?.amount ? String(loanDraft.amount) : '',
    term: loanDraft?.term ? String(loanDraft.term) : '',
    rate: loanDraft?.rate ? String(loanDraft.rate) : '',
    document: null
  });
  // idle | sending | sent | error
  const [status, setStatus] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  // Home calculator se aaya hai ya nahi (summary dikhane ke liye)
  const [fromCalculator] = useState(Boolean(loanDraft));

  const handleChange = (e) => {
    const { name, type, value, files } = e.target;
    setForm((prev) => ({
      ...prev,
      [name]: type === 'file' ? (files[0] || null) : value
    }));
  };

  // Poora data (form + calculator ki details + optional document) Brevo API ke through email pe bhejo
  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus('sending');
    setErrorMessage('');

    try {
      const result = await sendEmailViaBrevo({
        type: 'loan-application',
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        bankName: form.bankName.trim(),
        fullAddress: form.fullAddress.trim(),
        pinCode: form.pinCode.trim(),
        purpose: form.purpose,
        amount: form.amount,
        term: form.term,
        rate: form.rate,
        document: form.document
      });

      if (result.ok) {
        setStatus('sent');
        if (onSubmitted) {
          onSubmitted(form);
        } else if (setPage) {
          setPage('thank-you');
        }
      } else {
        setErrorMessage(
          result.error || 'Something went wrong and your details could not be sent. Please try again.'
        );
        setStatus('error');
      }
    } catch (err) {
      setErrorMessage('Network error: could not reach the mail server. Please check your internet connection and try again.');
      setStatus('error');
    }
  };

  return (
    <div className="apply-page">
      <section className="apply-hero">
        <div className="container">
          <h1>Apply for a Loan</h1>
          <p>Fast, simple, and secure. Get approved in minutes.</p>
        </div>
      </section>

      <section className="apply-section">
        <div className="apply-container">
          <div className="form-card card">
            {status === 'sent' ? (
              <div className="form-success">
                <span className="material-symbols-outlined">check_circle</span>
                <h2>Thank you, {form.fullName || 'there'}!</h2>
                <p>Your application has been sent to our team. We will contact you shortly.</p>
              </div>
            ) : (
              <>
                {fromCalculator && (
                  <div className="estimate-summary">
                    <span className="material-symbols-outlined">calculate</span>
                    <div className="estimate-summary-body">
                      <span className="estimate-summary-label">Your selection from the home page calculator</span>
                      <div className="estimate-summary-values">
                        <span className="estimate-chip">{form.purpose || 'Loan Purpose'}</span>
                        <span className="estimate-chip">
                          ${form.amount ? Number(form.amount).toLocaleString('en-US') : '—'}
                        </span>
                        <span className="estimate-chip">
                          {form.term ? `${form.term} Months` : '— Months'}
                        </span>
                        <span className="estimate-chip">
                          {form.rate ? `${form.rate}% APR` : '— APR'}
                        </span>
                      </div>
                    </div>
                  </div>
                )}

                {status === 'error' && (
                  <div className="form-error">
                    {errorMessage || 'Something went wrong and your details could not be sent. Please try again.'}
                  </div>
                )}

                <form className="apply-form" onSubmit={handleSubmit}>
                  <h2>Your Details</h2>

                  <input
                    name="fullName"
                    type="text"
                    placeholder="Full Name"
                    value={form.fullName}
                    onChange={handleChange}
                    required
                  />
                  <input
                    name="email"
                    type="email"
                    placeholder="Email Address"
                    value={form.email}
                    onChange={handleChange}
                    required
                  />
                  <input
                    name="phone"
                    type="tel"
                    placeholder="Phone Number"
                    value={form.phone}
                    onChange={handleChange}
                    required
                  />
                  <input
                    name="bankName"
                    type="text"
                    placeholder="Bank Name"
                    value={form.bankName}
                    onChange={handleChange}
                    required
                  />
                  <textarea
                    name="fullAddress"
                    rows="3"
                    placeholder="Full Address"
                    value={form.fullAddress}
                    onChange={handleChange}
                    required
                  />
                  <input
                    name="pinCode"
                    type="text"
                    placeholder="Pin Code"
                    value={form.pinCode}
                    onChange={handleChange}
                    required
                  />

                  <select name="purpose" value={form.purpose} onChange={handleChange}>
                    <option value="">Select Loan Purpose</option>
                    {LOAN_PURPOSES.map((purpose) => (
                      <option key={purpose} value={purpose}>{purpose}</option>
                    ))}
                  </select>

                  <input
                    name="amount"
                    type="number"
                    placeholder="Loan Amount"
                    value={form.amount}
                    onChange={handleChange}
                  />

                  <label className="upload-area">
                    <span className="material-symbols-outlined">upload_file</span>
                    <p>{form.document ? form.document.name : 'Upload Document (Optional)'}</p>
                    <input name="document" type="file" onChange={handleChange} />
                  </label>

                  <button
                    type="submit"
                    className="btn-primary submit-btn"
                    disabled={status === 'sending'}
                  >
                    {status === 'sending' ? 'Sending...' : 'Submit'}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

export default Apply;
