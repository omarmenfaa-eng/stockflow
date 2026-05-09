import React, { useState } from 'react';

function Subscription({ user }) {
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [loading, setLoading] = useState(false);

  const plans = [
    { 
      id: 'basic', 
      name: 'Basic', 
      price: 29, 
      features: ['500 Products', '1 User', 'Email Support'], 
      popular: false 
    },
    { 
      id: 'pro', 
      name: 'Professional', 
      price: 99, 
      features: ['5000 Products', '5 Users', 'Priority Support', 'Advanced Reports'], 
      popular: true 
    },
    { 
      id: 'enterprise', 
      name: 'Enterprise', 
      price: 299, 
      features: ['Unlimited Products', 'Unlimited Users', 'VIP Support', 'Full Customization'], 
      popular: false 
    }
  ];

  const handleSubscribe = (plan) => {
    setSelectedPlan(plan);
    setLoading(true);
    
    setTimeout(() => {
      alert(`✅ Successfully subscribed to ${plan.name} plan! Price: $${plan.price}/month`);
      setLoading(false);
    }, 1000);
  };

  return (
    <div className="subscription-container">
      <h2>💳 Subscription Plans</h2>
      <p className="subscription-desc">Choose the perfect plan for your store and start managing your inventory professionally</p>
      
      <div className="plans-grid">
        {plans.map(plan => (
          <div key={plan.id} className={`plan-card ${plan.popular ? 'popular' : ''}`}>
            {plan.popular && <div className="popular-badge">🌟 Most Popular</div>}
            <h3>{plan.name}</h3>
            <div className="price">
              <span className="currency">$</span>{plan.price}
              <span className="period">/month</span>
            </div>
            <ul className="features">
              {plan.features.map((feature, i) => (
                <li key={i}>✓ {feature}</li>
              ))}
            </ul>
            <button 
              onClick={() => handleSubscribe(plan)} 
              className="subscribe-btn" 
              disabled={loading}
            >
              {loading && selectedPlan?.id === plan.id ? 'Processing...' : 'Subscribe Now'}
            </button>
          </div>
        ))}
      </div>

      <div className="payment-methods">
        <h4>Accepted Payment Methods</h4>
        <div className="payment-icons">
          <span>💳 Visa</span>
          <span>💳 MasterCard</span>
          <span>💰 PayPal</span>
          <span>🏦 Bank Transfer</span>
        </div>
      </div>
    </div>
  );
}

export default Subscription;