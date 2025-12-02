import React, { useState, useEffect } from 'react';
import { BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, ScatterChart, Scatter } from 'recharts';
import { Users, ShoppingCart, TrendingUp, Package, Download, Upload, Play, RefreshCw } from 'lucide-react';

const CustomerSegmentationSystem = () => {
  const [activeTab, setActiveTab] = useState('upload');
  const [data, setData] = useState(null);
  const [segments, setSegments] = useState(null);
  const [recommendations, setRecommendations] = useState(null);
  const [processing, setProcessing] = useState(false);
  const [selectedSegment, setSelectedSegment] = useState(null);

  // Sample data generator
  const generateSampleData = () => {
    const customers = [];
    const products = ['Electronics', 'Clothing', 'Home & Garden', 'Books', 'Sports', 'Beauty', 'Food', 'Toys'];
    const customerNames = ['Customer_A', 'Customer_B', 'Customer_C', 'Customer_D', 'Customer_E'];
    
    for (let i = 1; i <= 500; i++) {
      const numPurchases = Math.floor(Math.random() * 20) + 1;
      for (let j = 0; j < numPurchases; j++) {
        customers.push({
          customer_id: `CUST_${String(i).padStart(4, '0')}`,
          customer_name: customerNames[Math.floor(Math.random() * customerNames.length)],
          product_category: products[Math.floor(Math.random() * products.length)],
          amount: Math.floor(Math.random() * 500) + 10,
          quantity: Math.floor(Math.random() * 5) + 1,
          purchase_date: new Date(2024, Math.floor(Math.random() * 12), Math.floor(Math.random() * 28) + 1).toISOString().split('T')[0]
        });
      }
    }
    return customers;
  };

  // Data cleaning and feature engineering
  const processData = (rawData) => {
    const customerMetrics = {};
    
    rawData.forEach(row => {
      if (!customerMetrics[row.customer_id]) {
        customerMetrics[row.customer_id] = {
          customer_id: row.customer_id,
          total_spend: 0,
          purchase_frequency: 0,
          avg_order_value: 0,
          categories: {},
          recency: 0,
          first_purchase: new Date(row.purchase_date),
          last_purchase: new Date(row.purchase_date)
        };
      }
      
      const metrics = customerMetrics[row.customer_id];
      metrics.total_spend += row.amount;
      metrics.purchase_frequency += 1;
      metrics.categories[row.product_category] = (metrics.categories[row.product_category] || 0) + 1;
      
      const purchaseDate = new Date(row.purchase_date);
      if (purchaseDate < metrics.first_purchase) metrics.first_purchase = purchaseDate;
      if (purchaseDate > metrics.last_purchase) metrics.last_purchase = purchaseDate;
    });

    // Calculate derived metrics
    const today = new Date('2024-12-31');
    Object.values(customerMetrics).forEach(customer => {
      customer.avg_order_value = customer.total_spend / customer.purchase_frequency;
      customer.recency = Math.floor((today - customer.last_purchase) / (1000 * 60 * 60 * 24));
      customer.preferred_category = Object.keys(customer.categories).reduce((a, b) => 
        customer.categories[a] > customer.categories[b] ? a : b
      );
    });

    return Object.values(customerMetrics);
  };

  // K-means clustering implementation
  const performClustering = (processedData, k = 4) => {
    // Normalize features
    const features = processedData.map(c => [
      c.total_spend,
      c.purchase_frequency,
      c.recency,
      c.avg_order_value
    ]);

    const normalize = (arr) => {
      const transposed = arr[0].map((_, i) => arr.map(row => row[i]));
      return transposed.map(col => {
        const min = Math.min(...col);
        const max = Math.max(...col);
        return col.map(val => max === min ? 0 : (val - min) / (max - min));
      });
    };

    const normalized = normalize(features);
    const transposed = normalized[0].map((_, i) => normalized.map(row => row[i]));

    // Initialize centroids randomly
    let centroids = [];
    for (let i = 0; i < k; i++) {
      centroids.push(transposed[Math.floor(Math.random() * transposed.length)]);
    }

    // K-means iterations
    let iterations = 0;
    let changed = true;
    let assignments = new Array(transposed.length).fill(0);

    while (changed && iterations < 100) {
      changed = false;
      iterations++;

      // Assign points to nearest centroid
      transposed.forEach((point, idx) => {
        let minDist = Infinity;
        let cluster = 0;
        
        centroids.forEach((centroid, cIdx) => {
          const dist = point.reduce((sum, val, i) => 
            sum + Math.pow(val - centroid[i], 2), 0
          );
          if (dist < minDist) {
            minDist = dist;
            cluster = cIdx;
          }
        });

        if (assignments[idx] !== cluster) changed = true;
        assignments[idx] = cluster;
      });

      // Update centroids
      centroids = centroids.map((_, cIdx) => {
        const clusterPoints = transposed.filter((_, i) => assignments[i] === cIdx);
        if (clusterPoints.length === 0) return centroids[cIdx];
        
        return clusterPoints[0].map((_, featIdx) => {
          const sum = clusterPoints.reduce((s, p) => s + p[featIdx], 0);
          return sum / clusterPoints.length;
        });
      });
    }

    // Assign clusters to customers
    const segmentedCustomers = processedData.map((customer, idx) => ({
      ...customer,
      segment: assignments[idx]
    }));

    // Profile each segment
    const segmentProfiles = [];
    for (let i = 0; i < k; i++) {
      const segmentCustomers = segmentedCustomers.filter(c => c.segment === i);
      if (segmentCustomers.length === 0) continue;

      const avgSpend = segmentCustomers.reduce((s, c) => s + c.total_spend, 0) / segmentCustomers.length;
      const avgFreq = segmentCustomers.reduce((s, c) => s + c.purchase_frequency, 0) / segmentCustomers.length;
      const avgRecency = segmentCustomers.reduce((s, c) => s + c.recency, 0) / segmentCustomers.length;

      let segmentName = '';
      if (avgSpend > 3000 && avgFreq > 10) segmentName = 'VIP Customers';
      else if (avgSpend > 2000) segmentName = 'High Value';
      else if (avgFreq > 8) segmentName = 'Frequent Buyers';
      else if (avgRecency < 30) segmentName = 'Recent Customers';
      else segmentName = 'At Risk';

      segmentProfiles.push({
        segment: i,
        name: segmentName,
        count: segmentCustomers.length,
        avg_spend: avgSpend,
        avg_frequency: avgFreq,
        avg_recency: avgRecency,
        customers: segmentCustomers
      });
    }

    return { customers: segmentedCustomers, profiles: segmentProfiles };
  };

  // Recommendation engine
  const generateRecommendations = (rawData, segmentedCustomers) => {
    const recommendations = {};

    // Build product popularity by segment
    const segmentProducts = {};
    segmentedCustomers.forEach(customer => {
      if (!segmentProducts[customer.segment]) {
        segmentProducts[customer.segment] = {};
      }
    });

    rawData.forEach(purchase => {
      const customer = segmentedCustomers.find(c => c.customer_id === purchase.customer_id);
      if (customer) {
        const seg = customer.segment;
        if (!segmentProducts[seg][purchase.product_category]) {
          segmentProducts[seg][purchase.product_category] = 0;
        }
        segmentProducts[seg][purchase.product_category] += purchase.amount;
      }
    });

    // Generate top recommendations per segment
    Object.keys(segmentProducts).forEach(seg => {
      const products = segmentProducts[seg];
      const sorted = Object.entries(products)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([category, revenue]) => ({ category, revenue }));
      
      recommendations[seg] = sorted;
    });

    return recommendations;
  };

  // Process uploaded or sample data
  const handleProcessing = async () => {
    setProcessing(true);
    
    // Simulate async processing
    setTimeout(() => {
      const sampleData = data || generateSampleData();
      setData(sampleData);
      
      const processed = processData(sampleData);
      const segmentResult = performClustering(processed);
      const recs = generateRecommendations(sampleData, segmentResult.customers);
      
      setSegments(segmentResult);
      setRecommendations(recs);
      setProcessing(false);
      setActiveTab('segments');
    }, 1500);
  };

  // Generate PDF report (simulated)
  const generateReport = () => {
    if (!segments) return;

    const reportContent = `
CUSTOMER SEGMENTATION & RECOMMENDATION REPORT
=============================================

Executive Summary
-----------------
Total Customers Analyzed: ${segments.customers.length}
Number of Segments: ${segments.profiles.length}
Analysis Date: ${new Date().toLocaleDateString()}

Segment Profiles
----------------
${segments.profiles.map(profile => `
${profile.name} (Segment ${profile.segment})
  - Customer Count: ${profile.count}
  - Average Spend: $${profile.avg_spend.toFixed(2)}
  - Average Purchase Frequency: ${profile.avg_frequency.toFixed(1)} purchases
  - Average Recency: ${profile.avg_recency.toFixed(0)} days
  
  Top Recommended Categories:
${recommendations[profile.segment]?.map((rec, i) => 
  `    ${i + 1}. ${rec.category} ($${rec.revenue.toFixed(2)} revenue)`
).join('\n')}
`).join('\n')}

Strategic Recommendations
-------------------------
1. Focus retention efforts on VIP and High Value segments
2. Re-engage At Risk customers with targeted promotions
3. Nurture Recent Customers to increase lifetime value
4. Maintain engagement with Frequent Buyers through loyalty programs
`;

    const blob = new Blob([reportContent], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'segmentation_report.txt';
    a.click();
  };

  const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6'];

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-2">
            Customer Segmentation & Recommendation System
          </h1>
          <p className="text-gray-600">
            Advanced analytics for data-driven marketing strategies
          </p>
        </div>

        {/* Navigation Tabs */}
        <div className="bg-white rounded-lg shadow-lg mb-6">
          <div className="flex border-b">
            {['upload', 'segments', 'recommendations', 'insights'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 px-6 py-4 font-medium transition-colors ${
                  activeTab === tab
                    ? 'border-b-2 border-blue-500 text-blue-600'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                {tab === 'upload' && <Upload className="inline mr-2" size={18} />}
                {tab === 'segments' && <Users className="inline mr-2" size={18} />}
                {tab === 'recommendations' && <Package className="inline mr-2" size={18} />}
                {tab === 'insights' && <TrendingUp className="inline mr-2" size={18} />}
                {tab.charAt(0).toUpperCase() + tab.slice(1)}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* Upload Tab */}
            {activeTab === 'upload' && (
              <div className="text-center py-12">
                <Upload className="mx-auto mb-4 text-blue-500" size={48} />
                <h2 className="text-2xl font-bold mb-4">Upload Customer Data</h2>
                <p className="text-gray-600 mb-6">
                  Upload a CSV file with customer purchase history or use sample data
                </p>
                
                <div className="space-y-4">
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 hover:border-blue-500 transition-colors">
                    <input
                      type="file"
                      accept=".csv"
                      className="hidden"
                      id="file-upload"
                      onChange={(e) => {
                        if (e.target.files[0]) {
                          alert('CSV parsing would be implemented with Papa Parse library');
                        }
                      }}
                    />
                    <label
                      htmlFor="file-upload"
                      className="cursor-pointer text-blue-600 hover:text-blue-700 font-medium"
                    >
                      Click to upload CSV file
                    </label>
                  </div>

                  <div className="text-gray-500">or</div>

                  <button
                    onClick={handleProcessing}
                    disabled={processing}
                    className="bg-blue-600 text-white px-8 py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                  >
                    {processing ? (
                      <>
                        <RefreshCw className="inline mr-2 animate-spin" size={18} />
                        Processing Data...
                      </>
                    ) : (
                      <>
                        <Play className="inline mr-2" size={18} />
                        Use Sample Data & Start Analysis
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-8 text-left bg-gray-50 rounded-lg p-6">
                  <h3 className="font-bold mb-2">Expected CSV Format:</h3>
                  <code className="text-sm text-gray-700">
                    customer_id, customer_name, product_category, amount, quantity, purchase_date
                  </code>
                </div>
              </div>
            )}

            {/* Segments Tab */}
            {activeTab === 'segments' && segments && (
              <div>
                <div className="flex justify-between items-center mb-6">
                  <h2 className="text-2xl font-bold">Customer Segments</h2>
                  <button
                    onClick={generateReport}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 transition-colors"
                  >
                    <Download className="inline mr-2" size={18} />
                    Export Report
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                  {segments.profiles.map((profile, idx) => (
                    <div
                      key={idx}
                      className="bg-gradient-to-br from-white to-gray-50 rounded-lg shadow p-6 border-l-4 cursor-pointer hover:shadow-lg transition-shadow"
                      style={{ borderLeftColor: COLORS[idx % COLORS.length] }}
                      onClick={() => setSelectedSegment(profile.segment)}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <Users size={24} style={{ color: COLORS[idx % COLORS.length] }} />
                        <span className="text-2xl font-bold">{profile.count}</span>
                      </div>
                      <h3 className="font-bold text-lg mb-1">{profile.name}</h3>
                      <div className="text-sm text-gray-600 space-y-1">
                        <div>Avg Spend: ${profile.avg_spend.toFixed(0)}</div>
                        <div>Frequency: {profile.avg_frequency.toFixed(1)}x</div>
                        <div>Recency: {profile.avg_recency.toFixed(0)} days</div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="font-bold text-lg mb-4">Segment Distribution</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={segments.profiles}
                          dataKey="count"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          label
                        >
                          {segments.profiles.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip />
                        <Legend />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>

                  <div className="bg-white rounded-lg shadow p-6">
                    <h3 className="font-bold text-lg mb-4">Average Spend by Segment</h3>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={segments.profiles}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="avg_spend" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            )}

            {/* Recommendations Tab */}
            {activeTab === 'recommendations' && recommendations && segments && (
              <div>
                <h2 className="text-2xl font-bold mb-6">Product Recommendations by Segment</h2>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {segments.profiles.map((profile, idx) => (
                    <div key={idx} className="bg-white rounded-lg shadow-lg p-6">
                      <div className="flex items-center mb-4">
                        <div
                          className="w-3 h-3 rounded-full mr-3"
                          style={{ backgroundColor: COLORS[idx % COLORS.length] }}
                        />
                        <h3 className="font-bold text-xl">{profile.name}</h3>
                      </div>
                      
                      <div className="mb-4 text-sm text-gray-600">
                        {profile.count} customers • Avg Spend: ${profile.avg_spend.toFixed(0)}
                      </div>

                      <div className="space-y-2">
                        <h4 className="font-semibold text-gray-700">Top Recommended Categories:</h4>
                        {recommendations[profile.segment]?.map((rec, i) => (
                          <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded">
                            <div className="flex items-center">
                              <span className="font-bold text-gray-400 mr-3">{i + 1}</span>
                              <Package className="mr-2 text-blue-500" size={18} />
                              <span className="font-medium">{rec.category}</span>
                            </div>
                            <span className="text-green-600 font-semibold">
                              ${rec.revenue.toFixed(0)}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="mt-4 p-3 bg-blue-50 rounded border border-blue-200">
                        <p className="text-sm text-blue-800">
                          <strong>Strategy:</strong> {
                            profile.name === 'VIP Customers' ? 'Offer exclusive products and early access to new releases' :
                            profile.name === 'High Value' ? 'Upsell premium products and bundles' :
                            profile.name === 'Frequent Buyers' ? 'Introduce loyalty rewards and subscription options' :
                            profile.name === 'Recent Customers' ? 'Welcome offers and onboarding campaigns' :
                            'Re-engagement campaigns with special discounts'
                          }
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Insights Tab */}
            {activeTab === 'insights' && segments && (
              <div>
                <h2 className="text-2xl font-bold mb-6">Business Insights & Analytics</h2>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                  <div className="bg-gradient-to-br from-blue-500 to-blue-600 text-white rounded-lg shadow-lg p-6">
                    <ShoppingCart className="mb-2" size={32} />
                    <div className="text-3xl font-bold mb-1">
                      ${segments.customers.reduce((s, c) => s + c.total_spend, 0).toFixed(0)}
                    </div>
                    <div className="text-blue-100">Total Revenue</div>
                  </div>

                  <div className="bg-gradient-to-br from-green-500 to-green-600 text-white rounded-lg shadow-lg p-6">
                    <Users className="mb-2" size={32} />
                    <div className="text-3xl font-bold mb-1">
                      {segments.customers.length}
                    </div>
                    <div className="text-green-100">Total Customers</div>
                  </div>

                  <div className="bg-gradient-to-br from-purple-500 to-purple-600 text-white rounded-lg shadow-lg p-6">
                    <TrendingUp className="mb-2" size={32} />
                    <div className="text-3xl font-bold mb-1">
                      ${(segments.customers.reduce((s, c) => s + c.total_spend, 0) / segments.customers.length).toFixed(0)}
                    </div>
                    <div className="text-purple-100">Avg Customer Value</div>
                  </div>
                </div>

                <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
                  <h3 className="font-bold text-lg mb-4">Purchase Frequency Distribution</h3>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={segments.profiles}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="avg_frequency" fill="#10b981" name="Avg Purchase Frequency" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white rounded-lg shadow-lg p-6">
                  <h3 className="font-bold text-lg mb-4">Key Recommendations</h3>
                  <div className="space-y-4">
                    <div className="flex items-start p-4 bg-blue-50 rounded-lg">
                      <div className="bg-blue-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 flex-shrink-0">
                        1
                      </div>
                      <div>
                        <h4 className="font-semibold mb-1">Focus on High-Value Retention</h4>
                        <p className="text-sm text-gray-700">
                          VIP and High Value segments represent the top revenue generators. Implement exclusive loyalty programs and personalized experiences.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start p-4 bg-green-50 rounded-lg">
                      <div className="bg-green-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 flex-shrink-0">
                        2
                      </div>
                      <div>
                        <h4 className="font-semibold mb-1">Re-engage At-Risk Customers</h4>
                        <p className="text-sm text-gray-700">
                          Deploy win-back campaigns with special offers to customers showing high recency scores before they churn.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start p-4 bg-purple-50 rounded-lg">
                      <div className="bg-purple-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 flex-shrink-0">
                        3
                      </div>
                      <div>
                        <h4 className="font-semibold mb-1">Nurture Recent Customers</h4>
                        <p className="text-sm text-gray-700">
                          Convert recent buyers into frequent customers through onboarding sequences and targeted product recommendations.
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start p-4 bg-orange-50 rounded-lg">
                      <div className="bg-orange-500 text-white rounded-full w-8 h-8 flex items-center justify-center mr-3 flex-shrink-0">
                        4
                      </div>
                      <div>
                        <h4 className="font-semibold mb-1">Optimize Product Mix</h4>
                        <p className="text-sm text-gray-700">
                          Use segment-specific product recommendations to increase cross-sell and upsell opportunities across all customer groups.
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CustomerSegmentationSystem;