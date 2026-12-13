import React from 'react';
import './ThankYou.css';

function ThankYou({ setPage, submissionData }) {
  const {
    fullName,
    email,
    phone,
    bankName,
    fullAddress,
    pinCode,
    purpose,
    amount,
    term,
    rate
  } = submissionData || {};

  const hasDetails = Boolean(
    fullName || email || phone || bankName || fullAddress || pinCode || purpose || amount
  );

  return (
    <div className="thankyou-page">
      <section className="thankyou-section">
        <div className="thankyou-container">
          <div className="thankyou-card card">
            <div className="thankyou-icon-wrap">
              <span className="material-symbols-outlined">check_circle</span>
            </div>

            <span className="thankyou-badge">Application Received</span>

            <h1>Thank You{fullName ? `, ${fullName}` : ''}!</h1>
            <p className="thankyou-subtitle">
              Your loan application has been successfully submitted. Our lending specialists are reviewing your details and will contact you shortly.
            </p>

            {hasDetails && (
              <div className="thankyou-summary">
                <h3>Submitted Application Summary</h3>
                <div className="thankyou-summary-grid">
                  {fullName && (
                    <div className="summary-item">
                      <span className="summary-label">Applicant Name</span>
                      <span className="summary-value">{fullName}</span>
                    </div>
                  )}
                  {email && (
                    <div className="summary-item">
                      <span className="summary-label">Email Address</span>
                      <span className="summary-value">{email}</span>
                    </div>
                  )}
                  {phone && (
                    <div className="summary-item">
                      <span className="summary-label">Phone Number</span>
                      <span className="summary-value">{phone}</span>
                    </div>
                  )}
                  {bankName && (
                    <div className="summary-item">
                      <span className="summary-label">Bank Name</span>
                      <span className="summary-value">{bankName}</span>
                    </div>
                  )}
                  {fullAddress && (
                    <div className="summary-item">
                      <span className="summary-label">Full Address</span>
                      <span className="summary-value">{fullAddress}</span>
                    </div>
                  )}
                  {pinCode && (
                    <div className="summary-item">
                      <span className="summary-label">Pin Code</span>
                      <span className="summary-value">{pinCode}</span>
                    </div>
                  )}
                  {purpose && (
                    <div className="summary-item">
                      <span className="summary-label">Loan Purpose</span>
                      <span className="summary-value">{purpose}</span>
                    </div>
                  )}
                  {amount && (
                    <div className="summary-item">
                      <span className="summary-label">Requested Amount</span>
                      <span className="summary-value">
                        ${Number(amount).toLocaleString('en-US')}
                      </span>
                    </div>
                  )}
                  {term && (
                    <div className="summary-item">
                      <span className="summary-label">Loan Term</span>
                      <span className="summary-value">{term} Months</span>
                    </div>
                  )}
                  {rate && (
                    <div className="summary-item">
                      <span className="summary-label">Estimated Rate</span>
                      <span className="summary-value">{rate}% APR</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            <div className="thankyou-steps">
              <h3>What Happens Next?</h3>
              <div className="steps-list">
                <div className="step-item">
                  <div className="step-num">1</div>
                  <div>
                    <h4>Application Review</h4>
                    <p>Our underwriting team verifies your submitted information.</p>
                  </div>
                </div>
                <div className="step-item">
                  <div className="step-num">2</div>
                  <div>
                    <h4>Specialist Outreach</h4>
                    <p>A loan advisor will reach out via phone or email with your tailored options.</p>
                  </div>
                </div>
                <div className="step-item">
                  <div className="step-num">3</div>
                  <div>
                    <h4>Fast Disbursal</h4>
                    <p>Once approved and finalized, funds are sent directly to your bank account.</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="thankyou-actions">
              <button
                type="button"
                className="btn-primary"
                onClick={() => setPage('home')}
              >
                <span className="material-symbols-outlined">home</span>
                <span>Back to Home</span>
              </button>
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setPage('apply')}
              >
                <span>Submit Another Request</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}

export default ThankYou;

