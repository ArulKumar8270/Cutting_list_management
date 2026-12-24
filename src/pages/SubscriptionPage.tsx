import React, { useEffect } from 'react';
import { supabase } from '../lib/supabaseClient';
import { useAuth } from '../context/AuthContext';

export const SubscriptionPage: React.FC = () => {
  const [inputCount, setInputCount] = React.useState(1);
  const staticPrice = 899;
  const { user } = useAuth();
  const [loading, setLoading] = React.useState(false);
  const [message, setMessage] = React.useState<string | null>(null);
  const { subscriptionData, onUpdateSubscription } = useAuth();

  const plans = [
    {
      id: 1,
      name: 'FREE',
      price: '0',
      color: 'red',
      features: [
        { text: 'Project limit 2', included: true },
        { text: 'Edit Option', included: false },
        { text: 'Export Excel Sheet', included: false },
        { text: 'Chat Solution', included: false },
        { text: '24 / 7 Suppport', included: true },
        { text: 'Cutomize Solution', included: false },
      ],
    },
    {
      id: 2,
      name: 'SELECT PROJECT COUNT',
      price: '899',
      color: 'blue',
      features: [
        { text: 'Edit Option', included: true },
        { text: 'Export Excel Sheet', included: true },
        { text: 'Chat Solution', included: true },
        { text: '24 / 7 Suppport', included: true },
        { text: 'Cutomize Solution', included: true },
      ],
    },
    {
      id: 3,
      name: 'STANDARD',
      price: '16999',
      color: 'orange',
      features: [
        { text: 'Project upto 20', included: true },
        { text: 'Edit Option', included: true },
        { text: 'Export Excel Sheet', included: true },
        { text: 'Chat Solution', included: true },
        { text: '24 / 7 Suppport', included: true },
        { text: 'Cutomize Solution', included: true },
        { text: 'Per Project 3 Chat Version', included: true }
      ],
    },
    {
      id: 4,
      name: 'PREMIUM',
      price: '26999',
      color: 'green',
      features: [
        { text: 'Project unlimited', included: true },
        { text: 'Edit Option', included: true },
        { text: 'Export Excel Sheet', included: true },
        { text: 'Chat Solution', included: true },
        { text: '24 / 7 Suppport', included: true },
        { text: 'Cutomize Solution', included: true },
        { text: 'Unlimited Chat Version', included: true }
      ],
    },
  ];

  const getColorClasses = (color: string) => {
    switch (color) {
      case 'blue':
        return {
          headerBg: 'bg-gray-800', // Dark blue for header
          ribbonBg: 'bg-blue-500',
          buttonBg: 'bg-blue-600 hover:bg-blue-700',
          checkColor: 'text-blue-500',
          crossColor: 'text-red-500',
        };
      case 'orange':
        return {
          headerBg: 'bg-gray-800', // Dark blue for header
          ribbonBg: 'bg-orange-500',
          buttonBg: 'bg-orange-600 hover:bg-orange-700',
          checkColor: 'text-orange-500',
          crossColor: 'text-red-500',
        };
      case 'green':
        return {
          headerBg: 'bg-gray-800', // Dark blue for header
          ribbonBg: 'bg-green-500',
          buttonBg: 'bg-green-600 hover:bg-green-700',
          checkColor: 'text-green-500',
          crossColor: 'text-red-500',
        };
      default:
        return {
          headerBg: 'bg-gray-800',
          ribbonBg: 'bg-gray-500',
          buttonBg: 'bg-gray-600 hover:bg-gray-700',
          checkColor: 'text-gray-500',
          crossColor: 'text-red-500',
        };
    }
  };

  const handleSubscribe = async (plan: any) => {
    if (!user) {
      setMessage('Please login to subscribe.');
      return;
    }
    setLoading(true);
    setMessage(null);

    // Determine subscription values
    const subscription_type = plan.id === 2 ? 'count' : plan.name.toLowerCase();
    const subscription_plan = plan.name;
    const subscription_price = plan.id === 2 ? inputCount * staticPrice : Number(plan.price);
    const subscription_count = plan.id === 2 ? inputCount : plan?.id === 3 ? 20 : null;
    const status = 'active';

    const { error } = await supabase
      .from('subscriptions')
      .insert([{
        customer_id: user.id,
        subscription_type,
        subscription_plan,
        subscription_price,
        subscription_count,
        status,
      }]);

    if (error) {
      setMessage('Subscription failed: ' + error.message);
    } else {
      setMessage('Subscription successful!');
      // Refresh current subscription
      const { data } = await supabase
        .from('subscriptions')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })
        .limit(1)
        .single();
      onUpdateSubscription(data);
    }
    setLoading(false);
  };

  // Helper to determine if this plan is the current subscription
  const isCurrentPlan = (plan: any) => {
    if (!subscriptionData) return false;
    if (plan.id === 2) {
      // For count plan, match type and count
      return (
        subscriptionData.subscription_type === 'count' &&
        subscriptionData.subscription_count === inputCount
      );
    }
    return (
      subscriptionData.subscription_plan === plan.name &&
      subscriptionData.subscription_price === Number(plan.price)
    );
  };

  return (
    <div className="min-h-screen bg-gray-200 flex flex-col items-center justify-center p-4">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 max-w-6xl mx-auto">
        {plans.map((plan, index) => {
          const colors = getColorClasses(plan.color);
          const disabled = isCurrentPlan(plan);
          return (
            <div
              key={index}
              className="relative bg-white rounded-lg shadow-xl overflow-hidden w-full max-w-sm mx-auto"
            >
              {/* Top Header Section */}
              <div className={`${colors.headerBg} text-white p-6 text-center rounded-t-lg`}>
                <h3 className="text-2xl font-bold uppercase">{plan.name}</h3>
                {plan?.id !== 2 ? <p className="text-sm opacity-80">PER MONTH</p> : null}
              </div>

              {/* Price Ribbon Section */}
              <div
                className={`relative ${colors.ribbonBg} text-white text-center py-4 px-6 -mt-4 transform -skew-y-3`}
                style={{ clipPath: 'polygon(0 0, 100% 0, 100% 100%, 0% 100%)' }}
              >
                {plan?.id === 2 ? (
                  <div className="flex justify-center items-center mb-2 space-x-2">
                    <button
                      type="button"
                      className="w-10 h-10 bg-blue-100 text-blue-700 rounded-lg border-2 border-blue-400 font-bold text-2xl flex items-center justify-center hover:bg-blue-200 transition"
                      onClick={() => setInputCount((prev) => Math.max(1, prev - 1))}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      value={inputCount}
                      onChange={(e) => setInputCount(Math.max(1, Number(e.target.value)))}
                      min={1}
                      className="w-24 h-10 text-2xl font-bold text-blue-700 bg-white border-2 border-blue-400 rounded-lg text-center focus:outline-none focus:border-blue-600 transition"
                      style={{ boxShadow: '0 0 0 2px #3b82f6' }}
                    />
                    <button
                      type="button"
                      className="w-10 h-10 bg-blue-100 text-blue-700 rounded-lg border-2 border-blue-400 font-bold text-2xl flex items-center justify-center hover:bg-blue-200 transition"
                      onClick={() => setInputCount((prev) => prev + 1)}
                    >
                      +
                    </button>
                  </div>
                ) : null}
                <div className="transform skew-y-3">
                  <span className="text-4xl font-extrabold">{plan?.id === 2 ? inputCount * staticPrice : plan.price}</span>
                </div>
              </div>

              {/* Features List Section */}
              <div className="p-6">
                <ul className="space-y- text-gray-700" style={{ lineHeight: "2.5" }}>
                  {plan.features.map((feature, featureIndex) => (
                    <li key={featureIndex} className="flex items-center">
                      {feature.included ? (
                        <svg
                          className={`w-5 h-5 mr-2 ${colors.checkColor}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M5 13l4 4L19 7"
                          ></path>
                        </svg>
                      ) : (
                        <svg
                          className={`w-5 h-5 mr-2 ${colors.crossColor}`}
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                          xmlns="http://www.w3.org/2000/svg"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M6 18L18 6M6 6l12 12"
                          ></path>
                        </svg>
                      )}
                      {feature.text}
                    </li>
                  ))}
                </ul>
              </div>

              {/* Order Button */}
              <div className="p-6 pt-0 text-center">
                {plan?.id !== 1 ? <button
                  className={`${colors.buttonBg} text-white font-bold py-3 px-8 rounded-full transition duration-300 inline-flex items-center ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                  disabled={loading || disabled}
                  onClick={() => handleSubscribe(plan)}
                >
                  {disabled ? 'Current Subscription' : loading ? 'Processing...' : 'Subscribe Now'}
                  <svg
                    className="w-4 h-4 ml-2"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth="2"
                      d="M9 5l7 7-7 7"
                    ></path>
                  </svg>
                </button> : null}
                {message && <div className="mt-2 text-sm text-blue-700">{message}</div>}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};