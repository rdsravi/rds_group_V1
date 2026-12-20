function ServicesPage() {

  const services = [

    {
      category: "Software & Management Systems",
      lottie: "assets/images/animations/management.json",
      description: "Custom business software and management systems designed to automate operations, manage workflows and scale organizations.",

      items: [

        {
          title: "CRM Software",
          desc: "Customer Relationship Management systems to manage leads, customers and sales pipelines efficiently.",
          features: ["Lead Management", "Sales Pipeline", "Customer Tracking", "Automation Tools"]
        },

        {
          title: "ERP Systems",
          desc: "Enterprise Resource Planning systems that integrate business operations into one platform.",
          features: ["Finance Modules", "Inventory Control", "HR Management", "Business Analytics"]
        },

        {
          title: "HMS Software",
          desc: "Hospital Management Systems to manage patients, doctors, appointments and medical records.",
          features: ["Patient Records", "Appointment Scheduling", "Doctor Management", "Billing System"]
        },

        {
          title: "LMS Platforms",
          desc: "Learning Management Systems for online education and training platforms.",
          features: ["Course Management", "Student Dashboard", "Online Exams", "Progress Tracking"]
        },

        {
          title: "School Management Systems",
          desc: "Complete digital solutions to manage school administration and student data.",
          features: ["Attendance", "Exam Management", "Student Portal", "Parent Communication"]
        },

        {
          title: "Inventory Management",
          desc: "Inventory systems to track stock, orders and warehouse operations.",
          features: ["Stock Tracking", "Purchase Orders", "Warehouse Control", "Inventory Reports"]
        },

        {
          title: "HR Management Systems",
          desc: "HR platforms to manage employees, payroll, recruitment and attendance.",
          features: ["Employee Records", "Payroll", "Leave Management", "HR Reports"]
        },

        {
          title: "Billing & POS Systems",
          desc: "Retail billing and point-of-sale systems for shops and restaurants.",
          features: ["Billing Software", "POS Devices", "Sales Reports", "Inventory Sync"]
        },

        {
          title: "Custom Software Development",
          desc: "Custom built software designed specifically for unique business workflows.",
          features: ["Tailored Architecture", "Secure Systems", "Scalable Solutions", "Automation"]
        }

      ]
    },

    {
      category: "Web Development",
      lottie: "assets/images/animations/dev.json",
      description: "Professional websites and web platforms designed to help businesses grow online.",

      items: [

        {
          title: "Business Websites",
          desc: "Professional websites designed to represent your business online.",
          features: ["Responsive Design", "SEO Ready", "Fast Performance", "Modern UI"]
        },

        {
          title: "Portfolio Websites",
          desc: "Personal portfolio websites for developers, designers and professionals.",
          features: ["Project Showcase", "Resume Integration", "Modern Layout", "Mobile Friendly"]
        },

        {
          title: "E-commerce Websites",
          desc: "Complete online shopping platforms with payment integration.",
          features: ["Product Catalog", "Payment Gateway", "Order Tracking", "Admin Dashboard"]
        },

        {
          title: "Web Applications",
          desc: "Advanced browser based software platforms for businesses.",
          features: ["User Dashboards", "Secure Authentication", "Cloud Integration", "Real-time Data"]
        },

        {
          title: "Landing Pages",
          desc: "High converting marketing landing pages designed for campaigns.",
          features: ["Conversion Focused", "Lead Forms", "SEO Friendly", "Fast Loading"]
        },

        {
          title: "WordPress Development",
          desc: "Custom WordPress websites and theme development.",
          features: ["Custom Themes", "Plugin Integration", "SEO Tools", "Easy CMS"]
        },

        {
          title: "CMS Development",
          desc: "Custom content management systems for managing website content.",
          features: ["Admin Dashboard", "Content Editor", "Media Library", "User Roles"]
        },

        {
          title: "Website Redesign",
          desc: "Modern redesign solutions for outdated websites.",
          features: ["Modern UI", "Performance Optimization", "UX Improvements", "SEO Upgrade"]
        }

      ]
    },

    {
      category: "Mobile App Development",
      lottie: "assets/images/animations/app_dev.json",
      description: "High performance mobile apps for Android, iOS and cross-platform environments.",

      items: [

        {
          title: "Android Apps",
          desc: "Native Android applications built for performance and scalability.",
          features: ["Native Development", "Play Store Ready", "High Performance", "Secure APIs"]
        },

        {
          title: "iOS Apps",
          desc: "Premium iPhone and iPad applications built for Apple ecosystem.",
          features: ["Swift Development", "App Store Deployment", "Secure Apps", "Smooth UI"]
        },

        {
          title: "Flutter Apps",
          desc: "Cross-platform apps for Android and iOS using Flutter framework.",
          features: ["Single Codebase", "Fast UI", "High Performance", "Native Features"]
        },

        {
          title: "E-commerce Apps",
          desc: "Mobile shopping applications with product catalogs and payments.",
          features: ["Product Browsing", "Payment Gateway", "Order Tracking", "Push Notifications"]
        },

        {
          title: "Taxi Booking Apps",
          desc: "Ride booking applications similar to Uber and Ola.",
          features: ["Driver Tracking", "Real-time Maps", "Online Payments", "Ride History"]
        },

        {
          title: "Food Delivery Apps",
          desc: "Restaurant delivery apps for ordering and tracking food.",
          features: ["Restaurant Listings", "Order Management", "Live Tracking", "Payment Integration"]
        },

        {
          title: "On-Demand Service Apps",
          desc: "Apps for booking services like cleaning, repair and more.",
          features: ["Service Booking", "Provider Dashboard", "Live Tracking", "Notifications"]
        },

        {
          title: "Business Apps",
          desc: "Internal enterprise apps to manage operations and teams.",
          features: ["Employee Tools", "Workflow Automation", "Reports", "Secure Access"]
        }

      ]
    },

    {
      category: "Digital Marketing",
      lottie: "assets/images/animations/Digital Marketing.json",
      description: "Comprehensive digital marketing strategies to grow traffic, leads and brand visibility.",

      items: [

        {
          title: "SEO Optimization",
          desc: "Search engine optimization to improve rankings and organic traffic.",
          features: ["Keyword Research", "On-page SEO", "Technical SEO", "Backlink Strategy"]
        },

        {
          title: "Social Media Marketing",
          desc: "Marketing campaigns across major social media platforms.",
          features: ["Content Strategy", "Audience Growth", "Campaign Management", "Analytics"]
        },

        {
          title: "Google Ads",
          desc: "High performance advertising campaigns on Google platforms.",
          features: ["Search Ads", "Display Ads", "Conversion Tracking", "Optimization"]
        },

        {
          title: "Facebook Ads",
          desc: "Targeted advertising campaigns for Facebook and Instagram.",
          features: ["Audience Targeting", "Ad Creatives", "Campaign Optimization", "Analytics"]
        },

        {
          title: "Content Marketing",
          desc: "Content strategies including blogs, guides and media.",
          features: ["Blog Writing", "SEO Content", "Brand Storytelling", "Traffic Growth"]
        },

        {
          title: "Email Marketing",
          desc: "Automated email campaigns to nurture and convert leads.",
          features: ["Campaign Automation", "Lead Nurturing", "Email Templates", "Analytics"]
        },

        {
          title: "Brand Strategy",
          desc: "Brand positioning strategies to build strong identity.",
          features: ["Brand Identity", "Market Positioning", "Visual Strategy", "Messaging"]
        },

        {
          title: "Online Reputation Management",
          desc: "Improve brand credibility and online trust.",
          features: ["Review Monitoring", "Reputation Repair", "Brand Monitoring", "Customer Trust"]
        }

      ]
    },

    {
      category: "Cloud, AI & Technology",
      lottie: "assets/images/animations/Technology.json",
      description: "Advanced technology solutions including cloud infrastructure, AI and automation systems.",

      items: [

        {
          title: "Cloud Infrastructure",
          desc: "Cloud hosting and infrastructure using AWS, Google Cloud and other providers.",
          features: ["Scalable Servers", "Load Balancing", "Secure Hosting", "Cloud Deployment"]
        },

        {
          title: "Firebase Solutions",
          desc: "Backend services using Firebase for real-time applications.",
          features: ["Authentication", "Realtime Database", "Cloud Functions", "Hosting"]
        },

        {
          title: "DevOps & CI/CD",
          desc: "Automation pipelines for continuous development and deployment.",
          features: ["Automated Builds", "Deployment Pipelines", "Monitoring", "Version Control"]
        },

        {
          title: "AI Integration",
          desc: "Artificial intelligence solutions integrated into applications.",
          features: ["Machine Learning", "Predictive Systems", "Automation", "Smart Analytics"]
        },

        {
          title: "Chatbot Development",
          desc: "AI chatbots for websites, apps and customer support.",
          features: ["24/7 Support", "Automated Responses", "AI Training", "Integration"]
        },

        {
          title: "Data Analytics",
          desc: "Business intelligence dashboards and analytics systems.",
          features: ["Data Visualization", "Reports", "Predictive Insights", "Dashboards"]
        },

        {
          title: "Cybersecurity",
          desc: "Security audits and protection for applications and systems.",
          features: ["Security Testing", "Threat Detection", "Data Protection", "Compliance"]
        },

        {
          title: "Software Testing",
          desc: "Manual and automated QA testing for reliable applications.",
          features: ["Manual Testing", "Automation Testing", "Performance Testing", "Bug Tracking"]
        }

      ]
    }

  ];

  return `
  
  <section class="services-hero">
  
  <div class="container center">
  
  <h1>Technology Solutions & Digital Services</h1>
  
  <p>
  We provide complete digital solutions including software systems,
  mobile apps, modern websites, cloud infrastructure and digital marketing.
  </p>
  
  </div>
  
  </section>
  
  
  <section class="services-section">
  
  <div class="container">
  
  ${services.map(category => `

    <div class="category-card">
    
      <div class="category-top">
    
        <div class="category-animation">
    
          <lottie-player
            src="${category.lottie}"
            background="transparent"
            speed="1"
            loop
            autoplay>
          </lottie-player>
    
        </div>
    
        <div class="category-info">
    
          <h2>${category.category}</h2>
    
          <p class="category-desc">
            ${category.description || ""}
          </p>
    
        </div>
    
      </div>
    
    
      <div class="services-grid">
    
        ${category.items.map(service => `
    
        <div class="service-card">
    
          <h3>${service.title}</h3>
    
          <p class="service-desc">${service.desc}</p>
    
          ${service.features ? `
          <ul class="service-features">
            ${service.features.map(f => `<li>✓ ${f}</li>`).join("")}
          </ul>
          ` : ""}
    
        </div>
    
        `).join("")}
    
      </div>
    
    </div>
    
    `).join("")}

  
  </div>
  
  </section>
  
  
  
  <section class="services-cta">
  
  <div class="container cta-box">
  
  <h2>Have a Project in Mind?</h2>
  
  <p>Let's build something powerful together.</p>
  
  <a href="contact.html" class="btn-primary">
  Start Your Project
  </a>
  
  </div>
  
  </section>
  
  `;
}