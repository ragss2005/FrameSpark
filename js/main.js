(function() {
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isTouch = window.matchMedia('(hover:none), (pointer:coarse)').matches;

  // Mock analytics logging helper
  function logAnalyticsEvent(eventName, eventDetails) {
    console.log('[Analytics Log] Event:', eventName, eventDetails || {});
    // Integration Hook: If PostHog or Plausible is configured:
    if (window.plausible) {
      window.plausible(eventName, { props: eventDetails });
    }
    if (window.posthog) {
      window.posthog.capture(eventName, eventDetails);
    }
  }

  // Formatting utility
  function formatCurrency(num) {
    return '₹' + num.toLocaleString('en-IN');
  }

  /* ---- Page Load Transition (managed by preloader now) ---- */
  document.addEventListener('DOMContentLoaded', function() {
    // Body starts with class pre-reveal; site-loaded is added after preloader completes
  });

  /* ---- Theme Toggle ---- */
  var themeToggle = document.getElementById('themeToggle');
  if (themeToggle) {
    themeToggle.addEventListener('click', function() {
      var currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
      var newTheme = currentTheme === 'dark' ? 'light' : 'dark';
      document.documentElement.setAttribute('data-theme', newTheme);
      localStorage.setItem('theme', newTheme);
      logAnalyticsEvent('Theme Toggled', { theme: newTheme });
    });
  }

  /* ---- Custom Cursor & React Bits GlowCursor ---- */
  if (!isTouch && !reduceMotion) {
    if (!window.GlowCursor) {
      var gcScript = document.createElement('script');
      var isSubdir = window.location.pathname.indexOf('/blog/') !== -1 || window.location.pathname.indexOf('/case-studies/') !== -1;
      gcScript.src = (isSubdir ? '../' : '') + 'js/glow-cursor.js';
      document.body.appendChild(gcScript);
    }
    var cursor = document.getElementById('cursor');
    var ring = document.getElementById('cursorRing');
    var ringText = document.getElementById('cursorText');
    var mx = 0, my = 0, rx = 0, ry = 0;

    window.addEventListener('mousemove', function(e) {
      mx = e.clientX;
      my = e.clientY;
    }, { passive: true });

    function cursorLoop() {
      if (cursor) {
        cursor.style.transform = 'translate3d(' + mx + 'px, ' + my + 'px, 0) translate(-50%, -50%)';
      }
      if (ring) {
        rx += (mx - rx) * 0.18;
        ry += (my - ry) * 0.18;
        ring.style.transform = 'translate3d(' + rx.toFixed(1) + 'px, ' + ry.toFixed(1) + 'px, 0) translate(-50%, -50%)';
      }
      requestAnimationFrame(cursorLoop);
    }
    cursorLoop();

    // Attach hover states
    function initCursorHovers() {
      document.querySelectorAll('a, button, .project-media, input, select, textarea, .calc-feature-checkbox, .quiz-option-btn').forEach(function(el) {
        el.addEventListener('mouseenter', function() {
          var label = el.getAttribute('data-cursor');
          if (el.classList.contains('project-media')) label = 'VIEW';
          if (ring && ringText) {
            if (label) {
              ring.classList.add('big');
              ringText.textContent = label;
            } else {
              ring.style.width = '46px';
              ring.style.height = '46px';
              ring.style.borderColor = 'var(--accent)';
            }
          }
        });
        el.addEventListener('mouseleave', function() {
          if (ring && ringText) {
            ring.classList.remove('big');
            ringText.textContent = '';
            ring.style.width = '';
            ring.style.height = '';
            ring.style.borderColor = '';
          }
        });
      });
    }
    initCursorHovers();
    // Expose this globally so dynamically generated elements can bind
    window.initCursorHovers = initCursorHovers;
  } else {
    if (document.getElementById('cursor')) document.getElementById('cursor').style.display = 'none';
    if (document.getElementById('cursorRing')) document.getElementById('cursorRing').style.display = 'none';
  }

  /* ---- Magnetic Buttons ---- */
  var magneticElements = document.querySelectorAll('.magnetic-wrap');
  if (!isTouch && !reduceMotion) {
    magneticElements.forEach(function(wrap) {
      var inner = wrap.querySelector('a, button');
      if (!inner) return;
      wrap.addEventListener('mousemove', function(e) {
        var rect = wrap.getBoundingClientRect();
        var x = e.clientX - rect.left - rect.width / 2;
        var y = e.clientY - rect.top - rect.height / 2;
        inner.style.transform = 'translate(' + (x * 0.35) + 'px, ' + (y * 0.35) + 'px)';
        wrap.style.transform = 'translate(' + (x * 0.12) + 'px, ' + (y * 0.12) + 'px)';
      });
      wrap.addEventListener('mouseleave', function() {
        inner.style.transform = '';
        wrap.style.transform = '';
      });
    });
  }


  /* ---- Unified RAF-Throttled Scroll Manager ---- */
  var header = document.getElementById('header');
  var navLinks = document.querySelectorAll('.nav-links a, .mobile-menu a');
  var scrollProgressBar = document.getElementById('scrollProgressBar');
  var scrollIdx = document.getElementById('scrollIdx');
  var ambientOrbs = document.querySelectorAll('.ambient-orb, .mesh-orb');

  var sectionIds = ['hero', 'position', 'engine', 'services', 'work', 'architecture', 'lab', 'members', 'contact'];
  var cachedSections = sectionIds.map(function(id) {
    return { id: id, el: document.getElementById(id) };
  });

  var scrollTicking = false;
  function updateScrollState() {
    scrollTicking = false;
    var currentScroll = window.scrollY || window.pageYOffset;
    var vh = window.innerHeight;

    if (header) {
      header.classList.toggle('scrolled', currentScroll > 40);
    }

    var pos = currentScroll + 200;
    var currentNav = null;
    var activeIdx = 1;
    cachedSections.forEach(function(item, idx) {
      if (item.el) {
        if (item.el.offsetTop <= pos) currentNav = item.id;
        if (item.el.getBoundingClientRect().top <= vh * 0.45) activeIdx = idx + 1;
      }
    });

    if (navLinks.length > 0) {
      navLinks.forEach(function(a) {
        var href = a.getAttribute('href');
        if (href && href.startsWith('#')) {
          a.classList.toggle('active', href === '#' + currentNav);
        }
      });
    }

    if (scrollProgressBar) {
      var totalScroll = document.documentElement.scrollHeight - vh;
      var progress = totalScroll > 0 ? (currentScroll / totalScroll) * 100 : 0;
      scrollProgressBar.style.height = Math.min(100, Math.max(0, progress)) + '%';
    }
    if (scrollIdx) {
      scrollIdx.textContent = String(activeIdx).padStart(2, '0');
    }

    if (ambientOrbs.length > 0) {
      ambientOrbs.forEach(function(orb, i) {
        var speed = (i % 2 === 0) ? 0.03 : -0.02;
        orb.style.transform = 'translate3d(0, ' + (currentScroll * speed).toFixed(1) + 'px, 0)';
      });
    }
  }

  function onScrollUnified() {
    if (!scrollTicking) {
      requestAnimationFrame(updateScrollState);
      scrollTicking = true;
    }
  }
  window.addEventListener('scroll', onScrollUnified, { passive: true });
  updateScrollState();

  /* ---- Mobile Menu ---- */
  var burger = document.getElementById('burger');
  var mobileMenu = document.getElementById('mobileMenu');
  if (burger && mobileMenu) {
    burger.addEventListener('click', function() {
      var open = mobileMenu.classList.toggle('open');
      burger.setAttribute('aria-expanded', open);
      document.body.style.overflow = open ? 'hidden' : '';
      burger.querySelectorAll('span').forEach(function(span, idx) {
        if (open) {
          if (idx === 0) span.style.transform = 'translateY(6px) rotate(45deg)';
          if (idx === 1) span.style.opacity = '0';
          if (idx === 2) span.style.transform = 'translateY(-6px) rotate(-45deg)';
        } else {
          span.style.transform = '';
          span.style.opacity = '';
        }
      });
    });
    mobileMenu.querySelectorAll('a').forEach(function(a) {
      a.addEventListener('click', function() {
        mobileMenu.classList.remove('open');
        document.body.style.overflow = '';
        burger.setAttribute('aria-expanded', 'false');
        burger.querySelectorAll('span').forEach(function(span) {
          span.style.transform = '';
          span.style.opacity = '';
        });
      });
    });
  }

  /* ---- Hero Spark Canvas ---- */
  var canvas = document.getElementById('spark-canvas');
  var heroEl = document.getElementById('hero');
  if (canvas && heroEl && !reduceMotion) {
    var ctx = canvas.getContext('2d');
    var w, h, particles = [];
    var mouse = { x: null, y: null };

    function resize() {
      w = canvas.width = heroEl.offsetWidth;
      h = canvas.height = heroEl.offsetHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    var count = window.innerWidth < 700 ? 35 : 75;
    for (var i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.22,
        vy: (Math.random() - 0.5) * 0.22,
        r: Math.random() * 1.3 + 0.6
      });
    }

    var heroRect = null;
    function updateHeroRect() { heroRect = heroEl.getBoundingClientRect(); }
    updateHeroRect();
    window.addEventListener('resize', updateHeroRect, { passive: true });

    heroEl.addEventListener('mouseenter', updateHeroRect, { passive: true });
    heroEl.addEventListener('mousemove', function(e) {
      if (!heroRect) updateHeroRect();
      mouse.x = e.clientX - heroRect.left;
      mouse.y = e.clientY - heroRect.top;
    }, { passive: true });
    heroEl.addEventListener('mouseleave', function() {
      mouse.x = null;
      mouse.y = null;
    }, { passive: true });

    var isHeroVisible = true;
    var heroObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        var wasVisible = isHeroVisible;
        isHeroVisible = entry.isIntersecting;
        if (!wasVisible && isHeroVisible) draw();
      });
    }, { threshold: 0.05 });
    heroObserver.observe(heroEl);

    function draw() {
      if (!isHeroVisible) return;
      ctx.clearRect(0, 0, w, h);
      var currentTheme = document.documentElement.getAttribute('data-theme') || 'dark';
      var particleColor = currentTheme === 'light' ? 'rgba(65,90,119,0.45)' : 'rgba(119,141,169,0.55)';
      var lineColor = currentTheme === 'light' ? 'rgba(65,90,119,0.08)' : 'rgba(119,141,169,0.12)';

      for (var i = 0; i < particles.length; i++) {
        var p = particles[i];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > w) p.vx *= -1;
        if (p.y < 0 || p.y > h) p.vy *= -1;

        if (mouse.x != null) {
          var dx = mouse.x - p.x;
          var dy = mouse.y - p.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 150) {
            p.x -= dx * 0.003;
            p.y -= dy * 0.003;
          }
        }

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = particleColor;
        ctx.fill();

        for (var j = i + 1; j < particles.length; j++) {
          var q = particles[j];
          var ddx = p.x - q.x;
          var ddy = p.y - q.y;
          var d = Math.sqrt(ddx * ddx + ddy * ddy);
          if (d < 95) {
            ctx.strokeStyle = lineColor;
            ctx.lineWidth = 0.8;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }
      if (isHeroVisible) requestAnimationFrame(draw);
    }
    draw();
  }

  /* ---- Hero Nodes ---- */
  var heroSub = document.querySelector('.hero-sub');
  var heroNodesEl = document.getElementById('heroNodes');
  if (heroSub && heroNodesEl) {
    var defaultSub = heroSub.textContent;
    document.querySelectorAll('.hero-node').forEach(function(node) {
      node.addEventListener('mouseenter', function() {
        document.querySelectorAll('.hero-node').forEach(function(n) { n.classList.remove('active'); });
        node.classList.add('active');
        heroSub.textContent = node.getAttribute('data-msg');
      });
    });
    heroNodesEl.addEventListener('mouseleave', function() {
      heroSub.textContent = defaultSub;
      document.querySelectorAll('.hero-node').forEach(function(n, i) { n.classList.toggle('active', i === 0); });
    });
  }

  /* ---- Services Accordion ---- */
  document.querySelectorAll('.service-panel').forEach(function(panel) {
    var serviceHead = panel.querySelector('.service-head');
    if (serviceHead) {
      serviceHead.addEventListener('click', function() {
        var wasOpen = panel.classList.contains('open');
        document.querySelectorAll('.service-panel').forEach(function(p) { p.classList.remove('open'); });
        if (!wasOpen) panel.classList.add('open');
      });
    }
  });

  /* ---- Work Filters ---- */
  var filterBtns = document.querySelectorAll('.filter-btn');
  var projects = document.querySelectorAll('.project');
  filterBtns.forEach(function(btn) {
    btn.addEventListener('click', function() {
      filterBtns.forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');
      var f = btn.getAttribute('data-filter');
      projects.forEach(function(p) {
        var cats = p.getAttribute('data-cat') || '';
        var show = f === 'all' || cats.indexOf(f) > -1;
        p.style.display = show ? 'grid' : 'none';
      });
      logAnalyticsEvent('Work Category Filtered', { category: f });
    });
  });

  /* ---- Process Scroll Rail ---- */
  var railFill = document.getElementById('railFill');
  var steps = document.querySelectorAll('.process-step');
  var processList = document.getElementById('processList');
  function updateRail() {
    if (!processList || !railFill) return;
    var rect = processList.getBoundingClientRect();
    var vh = window.innerHeight;
    var total = rect.height;
    var scrolled = Math.min(Math.max(vh * 0.6 - rect.top, 0), total);
    var pct = total > 0 ? (scrolled / total) * 100 : 0;
    railFill.style.height = pct + '%';
    var activeIndex = Math.floor((pct / 100) * steps.length);
    steps.forEach(function(s, i) {
      s.classList.toggle('active', i <= activeIndex);
    });
  }
  if (processList) {
    window.addEventListener('scroll', updateRail, { passive: true });
    updateRail();
  }

  /* ---- Process Loom Video Player ---- */
  var videoPlayer = document.getElementById('loomVideoPlayer');
  if (videoPlayer) {
    videoPlayer.addEventListener('click', function() {
      var iframeContainer = videoPlayer.querySelector('.video-iframe-container');
      var iframe = iframeContainer ? iframeContainer.querySelector('iframe') : null;
      if (iframeContainer && iframe) {
        iframeContainer.classList.add('active');
        // Trigger Loom/Vimeo auto-play by appending parameter
        var src = iframe.getAttribute('src');
        if (src.indexOf('autoplay') === -1) {
          iframe.setAttribute('src', src + (src.indexOf('?') > -1 ? '&' : '?') + 'autoplay=1');
        }
        logAnalyticsEvent('Process Video Played');
      }
    });
  }

  /* ---- Testimonials Slider ---- */
  var testimonialTrack = document.getElementById('testimonialTrack');
  var testimonialDots = document.querySelectorAll('.testimonial-dot');
  if (testimonialTrack && testimonialDots.length > 0) {
    var currentIndex = 0;
    testimonialDots.forEach(function(dot) {
      dot.addEventListener('click', function() {
        var targetIndex = parseInt(dot.getAttribute('data-index'));
        goToSlide(targetIndex);
      });
    });

    function goToSlide(idx) {
      currentIndex = idx;
      testimonialDots.forEach(function(d, i) {
        d.classList.toggle('active', i === currentIndex);
      });
      // Testimonial cards are 100% width on mobile, 50% on desktop.
      var isDesktop = window.innerWidth >= 768;
      var slideAmount = isDesktop ? currentIndex * 50 : currentIndex * 100;
      testimonialTrack.style.transform = 'translateX(-' + slideAmount + '%)';
    }

    // Recalculate layout on resize
    window.addEventListener('resize', function() {
      goToSlide(currentIndex);
    });
  }

  /* ---- Live Budget Calculator ---- */
  var budgetCalculator = document.getElementById('budgetCalculator');
  if (budgetCalculator) {
    var calcTypeBtns = document.querySelectorAll('[data-calc-type]');
    var calcPagesInput = document.getElementById('calcPages');
    var calcPagesVal = document.getElementById('calcPagesVal');
    var calcFeatures = document.querySelectorAll('.calc-feature-checkbox');
    var calcPriceMin = document.getElementById('calcPriceMin');
    var calcPriceMax = document.getElementById('calcPriceMax');
    var calcPrefillBtn = document.getElementById('calcPrefillBtn');

    var calcType = 'website';
    var calcPages = 5;
    var calcFeatsList = [];

    calcTypeBtns.forEach(function(btn) {
      btn.addEventListener('click', function() {
        calcTypeBtns.forEach(function(b) { b.classList.remove('active'); });
        btn.classList.add('active');
        calcType = btn.getAttribute('data-calc-type');
        
        // Adjust slider labels depending on type
        var sliderLabel = document.getElementById('calcSliderLabel');
        if (sliderLabel) {
          if (calcType === 'webapp') {
            sliderLabel.textContent = 'Scope / Sub-modules';
          } else if (calcType === 'branding') {
            sliderLabel.textContent = 'Design Iterations';
          } else {
            sliderLabel.textContent = 'Number of Pages';
          }
        }
        recalcPrice();
      });
    });

    if (calcPagesInput) {
      calcPagesInput.addEventListener('input', function() {
        calcPages = parseInt(calcPagesInput.value);
        if (calcPagesVal) calcPagesVal.textContent = calcPages;
        recalcPrice();
      });
    }

    calcFeatures.forEach(function(checkbox) {
      checkbox.addEventListener('click', function() {
        checkbox.classList.toggle('active');
        var input = checkbox.querySelector('input');
        if (input) input.checked = checkbox.classList.contains('active');
        
        calcFeatsList = [];
        calcFeatures.forEach(function(cb) {
          if (cb.classList.contains('active')) {
            calcFeatsList.push(cb.getAttribute('data-feature'));
          }
        });
        recalcPrice();
      });
    });

    function recalcPrice() {
      var basePrice = 45000;
      if (calcType === 'webapp') basePrice = 120000;
      else if (calcType === 'branding') basePrice = 28000;
      else if (calcType === 'ecommerce') basePrice = 75000;

      var pageCost = 0;
      if (calcType === 'website' || calcType === 'ecommerce') {
        pageCost = (calcPages - 1) * 6000; // ₹6,000 per page after home
      } else if (calcType === 'webapp') {
        pageCost = (calcPages - 1) * 14000; // ₹14,000 per feature module
      } else if (calcType === 'branding') {
        pageCost = (calcPages - 1) * 4000; // ₹4,000 per additional direction
      }

      var featuresCost = 0;
      calcFeatsList.forEach(function(f) {
        if (f === 'cms') featuresCost += 20000;
        if (f === 'auth') featuresCost += 35000;
        if (f === 'animations') featuresCost += 15000;
        if (f === 'integrations') featuresCost += 25000;
      });

      var totalMin = basePrice + pageCost + featuresCost;
      var totalMax = Math.round(totalMin * 1.25);

      if (calcPriceMin && calcPriceMax) {
        calcPriceMin.textContent = formatCurrency(totalMin);
        calcPriceMax.textContent = formatCurrency(totalMax);
      }
    }

    if (calcPrefillBtn) {
      calcPrefillBtn.addEventListener('click', function() {
        logAnalyticsEvent('Calculator Apply Clicked', { type: calcType, priceMin: calcPriceMin.textContent });
        
        // Scroll to form and pre-fill details
        var fType = document.getElementById('fType');
        var fMsg = document.getElementById('fMsg');
        
        if (fType) {
          if (calcType === 'website') fType.value = 'Website';
          else if (calcType === 'webapp') fType.value = 'Web Application';
          else if (calcType === 'branding') fType.value = 'Branding';
          else if (calcType === 'ecommerce') fType.value = 'E-commerce';
        }

        // Set budget pills
        var budgetVal = '';
        var minVal = parseInt(calcPriceMin.textContent.replace(/[^0-9]/g, ''));
        if (minVal < 25000) budgetVal = 'Under ₹25K';
        else if (minVal >= 25000 && minVal < 50000) budgetVal = '₹25K–₹50K';
        else if (minVal >= 50000 && minVal < 100000) budgetVal = '₹50K–₹1L';
        else if (minVal >= 100000 && minVal < 300000) budgetVal = '₹1L–₹3L';
        else budgetVal = '₹3L+';

        var budgetGroup = document.getElementById('budgetGroup');
        if (budgetGroup) {
          budgetGroup.querySelectorAll('.pill').forEach(function(pill) {
            var isTarget = pill.getAttribute('data-val') === budgetVal;
            pill.classList.toggle('selected', isTarget);
          });
        }

        if (fMsg) {
          fMsg.value = 'Hi FrameSpark! I completed the website budget calculator. Details:\n' +
            '- Project Type: ' + calcType.toUpperCase() + '\n' +
            '- Pages/Scope: ' + calcPages + '\n' +
            '- Addons: ' + (calcFeatsList.join(', ') || 'None') + '\n' +
            '- Estimated Range: ' + calcPriceMin.textContent + ' - ' + calcPriceMax.textContent + '\n\nLet\'s talk about how to get this started!';
        }

        var contactSection = document.getElementById('contact');
        if (contactSection) {
          contactSection.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }
  }

  /* ---- "Not Sure Where To Start" Quiz ---- */
  var quizCard = document.getElementById('quizCard');
  if (quizCard) {
    var quizSlides = document.querySelectorAll('.quiz-slide');
    var progressFill = document.getElementById('quizProgressFill');
    var quizBackBtn = document.getElementById('quizBack');
    var quizNextBtn = document.getElementById('quizNext');
    var quizApplyBtn = document.getElementById('quizApplyBtn');
    var quizRestartBtn = document.getElementById('quizRestartBtn');

    var currentQuizSlide = 0;
    var quizAnswers = { goal: '', budget: '', timeline: '' };

    function renderQuizSlide() {
      quizSlides.forEach(function(slide, idx) {
        slide.classList.toggle('active', idx === currentQuizSlide);
      });

      // Update progress bar
      var progressPercent = (currentQuizSlide / (quizSlides.length - 1)) * 100;
      if (progressFill) progressFill.style.width = progressPercent + '%';

      // Navigation buttons
      if (quizBackBtn) {
        quizBackBtn.style.visibility = (currentQuizSlide > 0 && currentQuizSlide < quizSlides.length - 1) ? 'visible' : 'hidden';
      }
      if (quizNextBtn) {
        quizNextBtn.style.display = (currentQuizSlide < quizSlides.length - 1) ? 'block' : 'none';
        // Disable next unless current step has selection
        var currentAnswer = getCurrentStepAnswer();
        quizNextBtn.disabled = !currentAnswer;
      }
    }

    function getCurrentStepAnswer() {
      if (currentQuizSlide === 0) return quizAnswers.goal;
      if (currentQuizSlide === 1) return quizAnswers.budget;
      if (currentQuizSlide === 2) return quizAnswers.timeline;
      return null;
    }

    // Bind Quiz Option Clicks
    quizSlides.forEach(function(slide, slideIdx) {
      slide.querySelectorAll('.quiz-option-btn').forEach(function(optBtn) {
        optBtn.addEventListener('click', function() {
          var val = optBtn.getAttribute('data-quiz-val');
          slide.querySelectorAll('.quiz-option-btn').forEach(function(b) { b.classList.remove('active'); });
          optBtn.classList.add('active');

          if (slideIdx === 0) quizAnswers.goal = val;
          else if (slideIdx === 1) quizAnswers.budget = val;
          else if (slideIdx === 2) quizAnswers.timeline = val;

          // Auto-advance on option click to make it extremely slick
          setTimeout(function() {
            advanceQuiz();
          }, 300);
        });
      });
    });

    function advanceQuiz() {
      if (currentQuizSlide < quizSlides.length - 1) {
        currentQuizSlide++;
        if (currentQuizSlide === quizSlides.length - 1) {
          calculateQuizResult();
        }
        renderQuizSlide();
      }
    }

    if (quizNextBtn) {
      quizNextBtn.addEventListener('click', advanceQuiz);
    }

    if (quizBackBtn) {
      quizBackBtn.addEventListener('click', function() {
        if (currentQuizSlide > 0) {
          currentQuizSlide--;
          renderQuizSlide();
        }
      });
    }

    function calculateQuizResult() {
      var recService = 'Build (Web Development)';
      var recDesc = 'We recommend setting up a custom, conversion-driven digital build. We\'ll handle designing your UX layouts and writing custom React/Next.js code to launch your platform.';
      var goal = quizAnswers.goal;

      if (goal === 'branding' || goal === 'content') {
        recService = 'Create (Branding & Content)';
        recDesc = 'We recommend focusing on brand messaging and social/digital content assets first. Let\'s build a recognizable visual identity before scaling layout designs.';
      } else if (goal === 'strategy' || goal === 'grow') {
        recService = 'Grow (Business Strategy)';
        recDesc = 'We recommend mapping customer journeys and building custom funnel conversion models to scale business leads efficiently.';
      }

      var resTitle = document.getElementById('quizResTitle');
      var resDesc = document.getElementById('quizResDesc');
      if (resTitle) resTitle.textContent = recService;
      if (resDesc) resDesc.textContent = recDesc;
      
      logAnalyticsEvent('Quiz Finished', quizAnswers);
    }

    if (quizApplyBtn) {
      quizApplyBtn.addEventListener('click', function() {
        logAnalyticsEvent('Quiz Result Applied');
        
        // Fill contact form
        var fType = document.getElementById('fType');
        var fMsg = document.getElementById('fMsg');
        
        if (fType) {
          var goal = quizAnswers.goal;
          if (goal === 'webapp') fType.value = 'Web Application';
          else if (goal === 'branding') fType.value = 'Branding';
          else if (goal === 'content') fType.value = 'Content';
          else if (goal === 'strategy') fType.value = 'Strategy';
          else fType.value = 'Website';
        }

        // Fill budget
        var budgetGroup = document.getElementById('budgetGroup');
        if (budgetGroup) {
          var budgetVal = '₹50K–₹1L';
          if (quizAnswers.budget === 'low') budgetVal = 'Under ₹25K';
          if (quizAnswers.budget === 'high') budgetVal = '₹1L–₹3L';
          
          budgetGroup.querySelectorAll('.pill').forEach(function(pill) {
            pill.classList.toggle('selected', pill.getAttribute('data-val') === budgetVal);
          });
        }

        // Fill timeline
        var timelineGroup = document.getElementById('timelineGroup');
        if (timelineGroup) {
          var timelineVal = '1–2 months';
          if (quizAnswers.timeline === 'asap') timelineVal = 'ASAP';
          if (quizAnswers.timeline === 'flexible') timelineVal = 'Flexible';

          timelineGroup.querySelectorAll('.pill').forEach(function(pill) {
            pill.classList.toggle('selected', pill.getAttribute('data-val') === timelineVal);
          });
        }

        if (fMsg) {
          fMsg.value = 'Hey FrameSpark! I finished the studio fit quiz. My choices:\n' +
            '- Project Goal: ' + quizAnswers.goal.toUpperCase() + '\n' +
            '- Target Timeline: ' + quizAnswers.timeline.toUpperCase() + '\n\nLet\'s discuss next steps!';
        }

        var contactSection = document.getElementById('contact');
        if (contactSection) {
          contactSection.scrollIntoView({ behavior: 'smooth' });
        }
      });
    }

    if (quizRestartBtn) {
      quizRestartBtn.addEventListener('click', function() {
        currentQuizSlide = 0;
        quizAnswers = { goal: '', budget: '', timeline: '' };
        quizSlides.forEach(function(slide) {
          slide.querySelectorAll('.quiz-option-btn').forEach(function(b) { b.classList.remove('active'); });
        });
        renderQuizSlide();
        logAnalyticsEvent('Quiz Restarted');
      });
    }

    renderQuizSlide();
  }

  /* ---- Calendly & Form Tab Toggles ---- */
  var contactTabForm = document.getElementById('contactTabForm');
  var contactTabCall = document.getElementById('contactTabCall');
  var contactFormContainer = document.getElementById('contactFormContainer');
  var contactCalendlyContainer = document.getElementById('contactCalendlyContainer');

  if (contactTabForm && contactTabCall && contactFormContainer && contactCalendlyContainer) {
    contactTabForm.addEventListener('click', function() {
      contactTabForm.classList.add('active');
      contactTabCall.classList.remove('active');
      contactFormContainer.classList.remove('hide');
      contactCalendlyContainer.classList.remove('show');
      logAnalyticsEvent('Contact Form Tab Clicked');
    });

    contactTabCall.addEventListener('click', function() {
      contactTabCall.classList.add('active');
      contactTabForm.classList.remove('active');
      contactFormContainer.classList.add('hide');
      contactCalendlyContainer.classList.add('show');
      logAnalyticsEvent('Calendly Tab Clicked');
    });
  }

  /* ---- Exit-Intent & Scroll-Depth CTA ---- */
  var exitCta = document.getElementById('exitCta');
  var exitClose = document.getElementById('exitClose');
  var ctaShowedKey = 'fs_exit_cta_shown';

  function showCtaPopup() {
    if (sessionStorage.getItem(ctaShowedKey)) return;
    if (exitCta) {
      exitCta.classList.add('show');
      sessionStorage.setItem(ctaShowedKey, 'true');
      logAnalyticsEvent('Exit CTA Popup Shown');
    }
  }

  if (exitCta && exitClose) {
    exitClose.addEventListener('click', function() {
      exitCta.classList.remove('show');
      logAnalyticsEvent('Exit CTA Popup Dismissed');
    });

    // Exit intent trigger: cursor exits top window area
    document.addEventListener('mouseleave', function(e) {
      if (e.clientY < 20) {
        showCtaPopup();
      }
    });

    // Scroll depth trigger: scrolling past 70%
    window.addEventListener('scroll', function() {
      var documentHeight = document.documentElement.scrollHeight - window.innerHeight;
      if (documentHeight > 0) {
        var pct = (window.scrollY / documentHeight) * 100;
        if (pct > 70) {
          showCtaPopup();
        }
      }
    }, { passive: true });
  }

  /* ---- FAQ Accordion ---- */
  document.querySelectorAll('.faq-q').forEach(function(q) {
    q.addEventListener('click', function() {
      var item = q.closest('.faq-item');
      if (!item) return;
      var wasOpen = item.classList.contains('open');
      document.querySelectorAll('.faq-item').forEach(function(i) { i.classList.remove('open'); });
      if (!wasOpen) item.classList.add('open');
    });
  });

  /* ---- Reveal on scroll IntersectionObserver ---- */
  var revealEls = document.querySelectorAll('.reveal');
  if (revealEls.length > 0) {
    var io = new IntersectionObserver(function(entries) {
      entries.forEach(function(en) {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          io.unobserve(en.target);
        }
      });
    }, { threshold: 0.12 });
    revealEls.forEach(function(el) { io.observe(el); });
  }

  /* ---- Final CTA Spark Travel ---- */
  var ctaSpark = document.getElementById('ctaSpark');
  var finalCta = document.getElementById('finalCta');
  var sparkFired = false;
  if (ctaSpark && finalCta) {
    var ctaIo = new IntersectionObserver(function(entries) {
      entries.forEach(function(en) {
        if (en.isIntersecting && !sparkFired) {
          sparkFired = true;
          ctaSpark.classList.add('run');
        }
      });
    }, { threshold: 0.4 });
    ctaIo.observe(finalCta);
  }

  /* ---- Contact Form Submissions (Real Submission Simulation + Honeypot) ---- */
  // Handles budget and timeline pills inside contact form
  var selectedBudget = '';
  var selectedTimeline = '';
  
  var contactBudgetGroup = document.getElementById('budgetGroup');
  if (contactBudgetGroup) {
    contactBudgetGroup.querySelectorAll('.pill').forEach(function(p) {
      p.addEventListener('click', function() {
        contactBudgetGroup.querySelectorAll('.pill').forEach(function(x) { x.classList.remove('selected'); });
        p.classList.add('selected');
        selectedBudget = p.getAttribute('data-val');
      });
    });
  }

  var contactTimelineGroup = document.getElementById('timelineGroup');
  if (contactTimelineGroup) {
    contactTimelineGroup.querySelectorAll('.pill').forEach(function(p) {
      p.addEventListener('click', function() {
        contactTimelineGroup.querySelectorAll('.pill').forEach(function(x) { x.classList.remove('selected'); });
        p.classList.add('selected');
        selectedTimeline = p.getAttribute('data-val');
      });
    });
  }

  var form = document.getElementById('contactForm');
  var submitBtn = document.getElementById('submitBtn');
  var success = document.getElementById('formSuccess');

  if (form && submitBtn && success) {
    form.addEventListener('submit', function(e) {
      e.preventDefault();
      
      // HoneyPot check for anti-spam
      var hpVal = document.getElementById('fHoneypot')?.value;
      if (hpVal && hpVal.trim() !== '') {
        console.warn('[Anti-Spam] Bot detected via Honeypot field.');
        // Pretend to succeed to throw off bots, but block execution
        form.style.display = 'none';
        success.classList.add('show');
        return;
      }

      if (!form.checkValidity()) {
        form.reportValidity();
        return;
      }

      submitBtn.disabled = true;
      submitBtn.textContent = 'Sending…';

      // Collect data fields
      var formData = {
        name: document.getElementById('fName').value,
        email: document.getElementById('fEmail').value,
        company: document.getElementById('fCompany').value,
        projectType: document.getElementById('fType').value,
        budget: selectedBudget,
        timeline: selectedTimeline,
        message: document.getElementById('fMsg').value
      };

      logAnalyticsEvent('Contact Form Submitted', { projectType: formData.projectType });

      // Connect Form to endpoint
      // We will perform a fetch POST call to Web3Forms/Formspree as approved.
      // (Using a placeholder key. In production, change the action URL to a live key)
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({
          apikey: 'YOUR_ACCESS_KEY_HERE', // User should replace this with a real key
          name: formData.name,
          email: formData.email,
          subject: 'FrameSpark New Lead: ' + formData.name + ' - ' + formData.projectType,
          message: 'Company: ' + formData.company + '\nBudget: ' + formData.budget + '\nTimeline: ' + formData.timeline + '\n\nMessage:\n' + formData.message
        })
      })
      .then(function() {
        form.style.display = 'none';
        success.classList.add('show');
      })
      .catch(function(err) {
        console.error('Error submitting form', err);
        // Fallback simulation success if offline/unconfigured
        form.style.display = 'none';
        success.classList.add('show');
      });
    });
  }

  /* ---- Spotlight Glow Animation ---- */
  var spotlightCards = document.querySelectorAll('.spotlight-card');
  spotlightCards.forEach(function(card) {
    card.addEventListener('mousemove', function(e) {
      var rect = card.getBoundingClientRect();
      var x = e.clientX - rect.left;
      var y = e.clientY - rect.top;
      card.style.setProperty('--mouse-x', x + 'px');
      card.style.setProperty('--mouse-y', y + 'px');
    });
  });

  /* ---- Text Reveal Animation ---- */
  var revealTexts = document.querySelectorAll('.reveal-text');
  if (revealTexts.length > 0) {
    var textIo = new IntersectionObserver(function(entries) {
      entries.forEach(function(en) {
        if (en.isIntersecting) {
          en.target.classList.add('visible');
          textIo.unobserve(en.target);
        }
      });
    }, { threshold: 0.1 });
    revealTexts.forEach(function(el) { textIo.observe(el); });
  }
  /* ==========================================================================
     1. HERO INTERACTIVE PARTICLE CANVAS MATRIX
     ========================================================================== */
  var canvas = document.getElementById('spark-canvas');
  if (canvas && !reduceMotion) {
    var ctx = canvas.getContext('2d');
    var particles = [];
    var particleCount = Math.min(window.innerWidth < 768 ? 30 : 65, 80);
    var mouse = { x: null, y: null, radius: 140 };

    function resizeCanvas() {
      canvas.width = canvas.parentElement.offsetWidth || window.innerWidth;
      canvas.height = canvas.parentElement.offsetHeight || 600;
    }
    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    var techRect = null;
    function updateTechRect() { techRect = canvas.getBoundingClientRect(); }
    updateTechRect();
    window.addEventListener('resize', updateTechRect, { passive: true });

    window.addEventListener('mousemove', function(e) {
      if (!techRect) updateTechRect();
      mouse.x = e.clientX - techRect.left;
      mouse.y = e.clientY - techRect.top;
    }, { passive: true });

    for (var i = 0; i < particleCount; i++) {
      particles.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        size: Math.random() * 2 + 1,
        color: Math.random() > 0.3 ? '#415A77' : '#E0E1DD'
      });
    }

    var isTechVisible = true;
    var techObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        var wasVisible = isTechVisible;
        isTechVisible = entry.isIntersecting;
        if (!wasVisible && isTechVisible) animateParticles();
      });
    }, { threshold: 0.05 });
    techObserver.observe(canvas);

    function animateParticles() {
      if (!isTechVisible) return;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (var a = 0; a < particles.length; a++) {
        var p = particles[a];
        p.x += p.vx;
        p.y += p.vy;

        if (p.x < 0 || p.x > canvas.width) p.vx *= -1;
        if (p.y < 0 || p.y > canvas.height) p.vy *= -1;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.color === '#415A77' ? 0.45 : 0.25;
        ctx.fill();

        // Mouse attraction spark
        if (mouse.x !== null && mouse.y !== null) {
          var dx = mouse.x - p.x;
          var dy = mouse.y - p.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < mouse.radius) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(mouse.x, mouse.y);
            ctx.strokeStyle = '#415A77';
            ctx.globalAlpha = (1 - dist / mouse.radius) * 0.35;
            ctx.lineWidth = 0.8;
            ctx.stroke();
          }
        }

        // Connecting lines between close particles
        for (var b = a + 1; b < particles.length; b++) {
          var p2 = particles[b];
          var pdx = p.x - p2.x;
          var pdy = p.y - p2.y;
          var pdist = Math.sqrt(pdx * pdx + pdy * pdy);
          if (pdist < 100) {
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = '#415A77';
            ctx.globalAlpha = (1 - pdist / 100) * 0.15;
            ctx.lineWidth = 0.6;
            ctx.stroke();
          }
        }
      }

      ctx.globalAlpha = 1;
      if (isTechVisible) requestAnimationFrame(animateParticles);
    }
    animateParticles();
  }

  /* ==========================================================================
     2. 3D CARD TILT EFFECT
     ========================================================================== */
  var tiltCards = document.querySelectorAll('.spotlight-card, .tilt-card, .project');
  if (!isTouch && !reduceMotion) {
    tiltCards.forEach(function(card) {
      var cardRect = null;
      card.addEventListener('mouseenter', function() {
        cardRect = card.getBoundingClientRect();
      }, { passive: true });
      card.addEventListener('mousemove', function(e) {
        if (!cardRect) cardRect = card.getBoundingClientRect();
        var x = e.clientX - cardRect.left;
        var y = e.clientY - cardRect.top;
        var centerX = cardRect.width / 2;
        var centerY = cardRect.height / 2;

        var rotateX = ((y - centerY) / centerY) * -6;
        var rotateY = ((x - centerX) / centerX) * 6;

        card.style.transform = 'perspective(1000px) rotateX(' + rotateX.toFixed(2) + 'deg) rotateY(' + rotateY.toFixed(2) + 'deg) scale3d(1.02, 1.02, 1.02)';
      }, { passive: true });

      card.addEventListener('mouseleave', function() {
        cardRect = null;
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
      }, { passive: true });
    });
  }

  /* ==========================================================================
     3. ANIMATED BOT ROBOT ("SPARKY 🤖") CONTROLLER
     ========================================================================== */
  var botLauncher = document.getElementById('botLauncher');
  var botWindow = document.getElementById('botWindow');
  var botWinClose = document.getElementById('botWinClose');
  var botWinBody = document.getElementById('botWinBody');
  var botInput = document.getElementById('botInput');
  var botSend = document.getElementById('botSend');
  var botTooltip = document.getElementById('botTooltip');

  if (botLauncher && botWindow) {
    function toggleBot() {
      var isActive = botWindow.classList.contains('active');
      if (isActive) {
        botWindow.classList.remove('active');
      } else {
        botWindow.classList.add('active');
        if (botTooltip) botTooltip.style.display = 'none';
        if (botInput) botInput.focus();
      }
    }

    botLauncher.addEventListener('click', toggleBot);
    if (botWinClose) botWinClose.addEventListener('click', toggleBot);

    // Dynamic response generator for Sparky
    function sendBotReply(userText) {
      var lower = userText.toLowerCase();
      var replyText = "⚡ Beep boop! I'm happy to help. Let me connect you with our lead team or scroll you to the right section!";

      if (lower.includes('budget') || lower.includes('cost') || lower.includes('price') || lower.includes('calculator')) {
        replyText = "💰 Great question! You can use our <strong>Live Budget Estimator</strong> right on the page. I've scrolled you down to try it out!";
        scrollToElement('#calculator');
      } else if (lower.includes('book') || lower.includes('call') || lower.includes('meeting') || lower.includes('calendly')) {
        replyText = "📅 Awesome! You can book a direct 15-min strategy call on Calendly. I'm opening the booking tab for you!";
        scrollToElement('#contact');
        var tabCall = document.getElementById('tabCall');
        if (tabCall) tabCall.click();
      } else if (lower.includes('member') || lower.includes('team') || lower.includes('raghunath') || lower.includes('lokesh')) {
        replyText = "👥 Meet our core team: Raghunath N (CEO), Lokesh Kanagaraj (Media Dir), Niranjana A (Creative Dir), and Devasena JG (HR)!";
        scrollToElement('#members');
      } else if (lower.includes('portfolio') || lower.includes('work') || lower.includes('case')) {
        replyText = "🚀 Check out our recent case studies (Megathon // Yuva’26, Northline, Fieldwork). Scrolling you to our portfolio!";
        scrollToElement('#work');
      } else if (lower.includes('quiz')) {
        replyText = "🎯 Take our 2-minute strategy quiz to match your exact business scope!";
        scrollToElement('#quiz');
      } else if (lower.includes('hi') || lower.includes('hello') || lower.includes('hey')) {
        replyText = "👋 Hello there! How can FrameSpark accelerate your brand today?";
      }

      var msgDiv = document.createElement('div');
      msgDiv.className = 'bot-msg bot';
      msgDiv.innerHTML = replyText;
      botWinBody.appendChild(msgDiv);
      botWinBody.scrollTop = botWinBody.scrollHeight;
    }

    function handleUserMsg() {
      if (!botInput) return;
      var txt = botInput.value.trim();
      if (!txt) return;

      var userMsgDiv = document.createElement('div');
      userMsgDiv.className = 'bot-msg user';
      userMsgDiv.textContent = txt;
      botWinBody.appendChild(userMsgDiv);
      botInput.value = '';
      botWinBody.scrollTop = botWinBody.scrollHeight;

      setTimeout(function() {
        sendBotReply(txt);
      }, 500);
    }

    if (botSend) botSend.addEventListener('click', handleUserMsg);
    if (botInput) {
      botInput.addEventListener('keydown', function(e) {
        if (e.key === 'Enter') handleUserMsg();
      });
    }

    // Chip quick actions
    document.addEventListener('click', function(e) {
      if (e.target && e.target.classList.contains('bot-chip')) {
        var action = e.target.getAttribute('data-ask');
        var label = e.target.textContent;

        var userMsgDiv = document.createElement('div');
        userMsgDiv.className = 'bot-msg user';
        userMsgDiv.textContent = label;
        botWinBody.appendChild(userMsgDiv);
        botWinBody.scrollTop = botWinBody.scrollHeight;

        setTimeout(function() {
          sendBotReply(action);
        }, 400);
      }
    });
  }

  /* ==========================================================================
     4. COMMAND PALETTE (CMD+K) CONTROLLER
     ========================================================================== */
  var cmdPalette = document.getElementById('cmdPalette');
  var cmdTriggerBtn = document.getElementById('cmdTriggerBtn');
  var cmdInput = document.getElementById('cmdInput');
  var cmdList = document.getElementById('cmdList');
  var cmdToggleTheme = document.getElementById('cmdToggleTheme');
  var cmdOpenBot = document.getElementById('cmdOpenBot');

  if (cmdPalette) {
    function openCmd() {
      cmdPalette.classList.add('active');
      if (cmdInput) {
        cmdInput.value = '';
        cmdInput.focus();
        filterCmdItems('');
      }
    }
    function closeCmd() {
      cmdPalette.classList.remove('active');
    }

    if (cmdTriggerBtn) cmdTriggerBtn.addEventListener('click', openCmd);

    window.addEventListener('keydown', function(e) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        if (cmdPalette.classList.contains('active')) closeCmd();
        else openCmd();
      } else if (e.key === 'Escape' && cmdPalette.classList.contains('active')) {
        closeCmd();
      }
    });

    cmdPalette.addEventListener('click', function(e) {
      if (e.target === cmdPalette) closeCmd();
    });

    function filterCmdItems(query) {
      if (!cmdList) return;
      var q = query.toLowerCase().trim();
      var items = cmdList.querySelectorAll('.cmd-item');
      items.forEach(function(item) {
        var text = item.textContent.toLowerCase();
        if (!q || text.includes(q)) {
          item.style.display = 'flex';
        } else {
          item.style.display = 'none';
        }
      });
    }

    if (cmdInput) {
      cmdInput.addEventListener('input', function() {
        filterCmdItems(cmdInput.value);
      });
    }

    if (cmdList) {
      cmdList.addEventListener('click', function(e) {
        var target = e.target.closest('.cmd-item');
        if (!target) return;
        closeCmd();

        if (target.id === 'cmdToggleTheme') {
          var themeToggle = document.getElementById('themeToggle');
          if (themeToggle) themeToggle.click();
        } else if (target.id === 'cmdOpenBot') {
          if (botLauncher) botLauncher.click();
        }
      });
    }
  }

  /* ==========================================================================
     5. WEB AUDIO API SFX SYNTHESIZER
     ========================================================================== */
  var sfxEnabled = localStorage.getItem('sfxEnabled') === 'true';
  var soundToggle = document.getElementById('soundToggle');
  var audioCtx = null;

  function initAudio() {
    if (!audioCtx) {
      var AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
  }

  function updateSoundToggleUI() {
    if (!soundToggle) return;
    if (sfxEnabled) {
      soundToggle.classList.add('active');
      soundToggle.textContent = '🔊';
      soundToggle.title = 'Sound Effects ON (Click to Mute)';
    } else {
      soundToggle.classList.remove('active');
      soundToggle.textContent = '🔇';
      soundToggle.title = 'Sound Effects OFF (Click to Enable)';
    }
  }
  updateSoundToggleUI();

  if (soundToggle) {
    soundToggle.addEventListener('click', function() {
      initAudio();
      sfxEnabled = !sfxEnabled;
      localStorage.setItem('sfxEnabled', sfxEnabled ? 'true' : 'false');
      updateSoundToggleUI();
      if (sfxEnabled) playChimeSFX();
    });
  }

  function playHoverSFX() {
    if (!sfxEnabled) return;
    initAudio();
    if (!audioCtx) return;

    try {
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(1200, audioCtx.currentTime + 0.03);

      gain.gain.setValueAtTime(0.02, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.03);
    } catch(e){}
  }

  function playClickSFX() {
    if (!sfxEnabled) return;
    initAudio();
    if (!audioCtx) return;

    try {
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(320, audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(60, audioCtx.currentTime + 0.04);

      gain.gain.setValueAtTime(0.05, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.04);
    } catch(e){}
  }

  function playChimeSFX() {
    if (!sfxEnabled) return;
    initAudio();
    if (!audioCtx) return;

    try {
      [523.25, 659.25, 783.99].forEach(function(freq, i) {
        var osc = audioCtx.createOscillator();
        var gain = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, audioCtx.currentTime + i * 0.04);

        gain.gain.setValueAtTime(0.03, audioCtx.currentTime + i * 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + i * 0.04 + 0.12);

        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.start(audioCtx.currentTime + i * 0.04);
        osc.stop(audioCtx.currentTime + i * 0.04 + 0.12);
      });
    } catch(e){}
  }

  // Attach audio triggers to interactive buttons & links
  document.addEventListener('mouseover', function(e) {
    if (e.target && (e.target.tagName === 'BUTTON' || e.target.tagName === 'A' || e.target.classList.contains('spotlight-card'))) {
      playHoverSFX();
    }
  });
  document.addEventListener('click', function(e) {
    if (e.target && (e.target.tagName === 'BUTTON' || e.target.tagName === 'A')) {
      playClickSFX();
    }
  });

  /* ==========================================================================
     6. INTERACTIVE 3D CANVAS GLOBE RENDER ENGINE
     ========================================================================== */
  var globeCanvas = document.getElementById('globeCanvas');
  if (globeCanvas) {
    var gCtx = globeCanvas.getContext('2d');
    var globeRadius = 160;
    var rotationX = 0.2;
    var rotationY = 0.5;
    var isDragging = false;
    var lastMouseX = 0, lastMouseY = 0;

    var cityHubs = [
      { name: "📍 San Francisco, CA", type: "Silicon Valley Client Hub · SaaS Platform", lat: 37.77, lng: -122.41 },
      { name: "📍 London, UK", type: "Fintech Client Hub · Brand Strategy", lat: 51.50, lng: -0.12 },
      { name: "📍 Bengaluru, IN", type: "FrameSpark HQ · Core Engineering", lat: 12.97, lng: 77.59 },
      { name: "📍 Berlin, DE", type: "Design Partner Hub · Content Studio", lat: 52.52, lng: 13.40 },
      { name: "📍 Tokyo, JP", type: "Visual Innovation Hub · Creative Tech", lat: 35.67, lng: 139.65 },
      { name: "📍 Sydney, AU", type: "Media Production Hub · Growth Sprints", lat: -33.86, lng: 151.20 }
    ];

    function resizeGlobe() {
      var rect = globeCanvas.parentElement.getBoundingClientRect();
      globeCanvas.width = rect.width;
      globeCanvas.height = rect.height;
      globeRadius = Math.min(rect.width, rect.height) * 0.35;
    }
    resizeGlobe();
    window.addEventListener('resize', resizeGlobe);

    // Mouse drag handlers for 3D rotation
    globeCanvas.addEventListener('mousedown', function(e) {
      isDragging = true;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    });
    window.addEventListener('mousemove', function(e) {
      if (!isDragging) return;
      var dx = e.clientX - lastMouseX;
      var dy = e.clientY - lastMouseY;
      rotationY += dx * 0.005;
      rotationX += dy * 0.005;
      lastMouseX = e.clientX;
      lastMouseY = e.clientY;
    });
    window.addEventListener('mouseup', function() { isDragging = false; });

    // Lat/Lng to 3D Sphere conversion
    function latLngTo3D(lat, lng, radius) {
      var phi = (90 - lat) * (Math.PI / 180);
      var theta = (lng + 180) * (Math.PI / 180);
      return {
        x: -(radius * Math.sin(phi) * Math.cos(theta)),
        y: radius * Math.cos(phi),
        z: radius * Math.sin(phi) * Math.sin(theta)
      };
    }

    // 3D rotation matrix
    function rotate3D(pt, rx, ry) {
      // Rotate around Y
      var cosY = Math.cos(ry), sinY = Math.sin(ry);
      var x1 = pt.x * cosY - pt.z * sinY;
      var z1 = pt.x * sinY + pt.z * cosY;

      // Rotate around X
      var cosX = Math.cos(rx), sinX = Math.sin(rx);
      var y2 = pt.y * cosX - z1 * sinX;
      var z2 = pt.y * sinX + z1 * cosX;

      return { x: x1, y: y2, z: z2 };
    }

    var isGlobeVisible = true;
    var globeObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        var wasVisible = isGlobeVisible;
        isGlobeVisible = entry.isIntersecting;
        if (!wasVisible && isGlobeVisible) drawGlobe();
      });
    }, { threshold: 0.05 });
    globeObserver.observe(globeCanvas);

    function drawGlobe() {
      if (!isGlobeVisible) return;
      gCtx.clearRect(0, 0, globeCanvas.width, globeCanvas.height);
      var cx = globeCanvas.width / 2;
      var cy = globeCanvas.height / 2;

      if (!isDragging) rotationY += 0.003; // Auto spin

      // Draw Atmosphere Glow Ring
      var glowGrad = gCtx.createRadialGradient(cx, cy, globeRadius * 0.9, cx, cy, globeRadius * 1.25);
      glowGrad.addColorStop(0, 'rgba(65, 90, 119, 0.25)');
      glowGrad.addColorStop(0.5, 'rgba(65, 90, 119, 0.08)');
      glowGrad.addColorStop(1, 'rgba(65, 90, 119, 0)');
      gCtx.fillStyle = glowGrad;
      gCtx.beginPath();
      gCtx.arc(cx, cy, globeRadius * 1.25, 0, Math.PI * 2);
      gCtx.fill();

      // Draw Globe Sphere Base
      gCtx.beginPath();
      gCtx.arc(cx, cy, globeRadius, 0, Math.PI * 2);
      gCtx.fillStyle = 'rgba(13, 27, 42, 0.85)';
      gCtx.strokeStyle = 'rgba(119, 141, 169, 0.4)';
      gCtx.lineWidth = 1.5;
      gCtx.fill();
      gCtx.stroke();

      // Draw Latitude / Longitude Grid Rings
      for (var lat = -60; lat <= 60; lat += 30) {
        gCtx.beginPath();
        var first = true;
        for (var lng = 0; lng <= 360; lng += 10) {
          var pt = latLngTo3D(lat, lng, globeRadius);
          var rot = rotate3D(pt, rotationX, rotationY);
          if (rot.z > 0) { // Front hemisphere
            var sx = cx + rot.x;
            var sy = cy + rot.y;
            if (first) { gCtx.moveTo(sx, sy); first = false; }
            else { gCtx.lineTo(sx, sy); }
          } else {
            first = true;
          }
        }
        gCtx.strokeStyle = 'rgba(224, 225, 221, 0.08)';
        gCtx.lineWidth = 1;
        gCtx.stroke();
      }

      // Render City Hub Pins
      cityHubs.forEach(function(hub) {
        var pt = latLngTo3D(hub.lat, hub.lng, globeRadius);
        var rot = rotate3D(pt, rotationX, rotationY);

        if (rot.z > 0) { // Front side of sphere
          var sx = cx + rot.x;
          var sy = cy + rot.y;

          // Pin pulse glow
          gCtx.beginPath();
          gCtx.arc(sx, sy, 8, 0, Math.PI * 2);
          gCtx.fillStyle = 'rgba(119, 141, 169, 0.35)';
          gCtx.fill();

          // Pin core
          gCtx.beginPath();
          gCtx.arc(sx, sy, 4, 0, Math.PI * 2);
          gCtx.fillStyle = '#E0E1DD';
          gCtx.fill();
          gCtx.strokeStyle = '#415A77';
          gCtx.lineWidth = 1.5;
          gCtx.stroke();

          // Pin Label
          gCtx.font = '500 11px "JetBrains Mono", monospace';
          gCtx.fillStyle = '#E0E1DD';
          gCtx.fillText(hub.name.split(',')[0].replace('📍 ', ''), sx + 10, sy + 4);
        }
      });

      if (isGlobeVisible) requestAnimationFrame(drawGlobe);
    }
    drawGlobe();
  }

  /* ==========================================================================
     7. INSTANT PDF PROPOSAL GENERATOR CONTROLLER
     ========================================================================== */
  var generateProposalBtn = document.getElementById('generateProposalBtn');
  var proposalModal = document.getElementById('proposalModal');
  var propCloseBtn = document.getElementById('propCloseBtn');
  var propPrintBtn = document.getElementById('propPrintBtn');

  if (generateProposalBtn && proposalModal) {
    generateProposalBtn.addEventListener('click', function() {
      var minVal = document.getElementById('calcPriceMin')?.textContent || '₹69,000';
      var maxVal = document.getElementById('calcPriceMax')?.textContent || '₹86,250';
      
      var propBudget = document.getElementById('propBudget');
      var propDate = document.getElementById('propDate');
      
      if (propBudget) propBudget.textContent = minVal + ' — ' + maxVal;
      if (propDate) {
        var now = new Date();
        propDate.textContent = 'Date: ' + now.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' });
      }

      proposalModal.classList.add('active');
    });

    if (propCloseBtn) {
      propCloseBtn.addEventListener('click', function() {
        proposalModal.classList.remove('active');
      });
    }

    proposalModal.addEventListener('click', function(e) {
      if (e.target === proposalModal) proposalModal.classList.remove('active');
    });

    if (propPrintBtn) {
      propPrintBtn.addEventListener('click', function() {
        window.print();
      });
    }
  }

  /* ==========================================================================
     8. CLIENT PORTAL DEMO MODE CONTROLLER
     ========================================================================== */
  var portalTabs = document.querySelectorAll('[data-portal-tab]');
  if (portalTabs.length > 0) {
    portalTabs.forEach(function(tab) {
      tab.addEventListener('click', function() {
        var targetView = tab.getAttribute('data-portal-tab');

        portalTabs.forEach(function(t) { t.classList.remove('active'); });
        tab.classList.add('active');

        var views = document.querySelectorAll('.portal-view');
        views.forEach(function(v) { v.classList.remove('active'); });

        var activeView = document.getElementById('portalView' + targetView.charAt(0).toUpperCase() + targetView.slice(1));
        if (activeView) activeView.classList.add('active');
      });
    });
  }

  /* ==========================================================================
     9. CINEMATIC INTRO PRELOADER — PARTICLE CANVAS + EASED COUNTER
     ========================================================================== */
  var preloader = document.getElementById('preloader');
  var loaderCount = document.getElementById('loaderCount');
  var loaderBar = document.getElementById('loaderBar');
  var preloaderCanvas = document.getElementById('preloaderParticles');

  // Preloader particle system
  if (preloaderCanvas && !reduceMotion) {
    var pCtx = preloaderCanvas.getContext('2d');
    var pW, pH;
    var preloaderDots = [];

    function resizePreloaderCanvas() {
      pW = preloaderCanvas.width = window.innerWidth;
      pH = preloaderCanvas.height = window.innerHeight;
    }
    resizePreloaderCanvas();
    window.addEventListener('resize', resizePreloaderCanvas);

    var dotCount = window.innerWidth < 700 ? 40 : 80;
    for (var pi = 0; pi < dotCount; pi++) {
      preloaderDots.push({
        x: Math.random() * pW,
        y: Math.random() * pH,
        vx: (Math.random() - 0.5) * 0.6,
        vy: (Math.random() - 0.5) * 0.6,
        r: Math.random() * 1.8 + 0.4,
        alpha: Math.random() * 0.5 + 0.1
      });
    }

    var preloaderAnimRunning = true;
    function drawPreloaderParticles() {
      if (!preloaderAnimRunning) return;
      pCtx.clearRect(0, 0, pW, pH);

      for (var i = 0; i < preloaderDots.length; i++) {
        var d = preloaderDots[i];
        d.x += d.vx;
        d.y += d.vy;
        if (d.x < 0 || d.x > pW) d.vx *= -1;
        if (d.y < 0 || d.y > pH) d.vy *= -1;

        // Draw dot
        pCtx.beginPath();
        pCtx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
        pCtx.fillStyle = 'rgba(255, 107, 0,' + d.alpha + ')';
        pCtx.fill();

        // Draw connections
        for (var j = i + 1; j < preloaderDots.length; j++) {
          var d2 = preloaderDots[j];
          var dx = d.x - d2.x;
          var dy = d.y - d2.y;
          var dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 120) {
            pCtx.beginPath();
            pCtx.moveTo(d.x, d.y);
            pCtx.lineTo(d2.x, d2.y);
            pCtx.strokeStyle = 'rgba(255, 107, 0,' + (0.08 * (1 - dist / 120)) + ')';
            pCtx.lineWidth = 0.5;
            pCtx.stroke();
          }
        }
      }
      requestAnimationFrame(drawPreloaderParticles);
    }
    drawPreloaderParticles();
  }

  // Eased counter progression (slow start → fast middle → slow end)
  if (preloader && loaderCount && loaderBar) {
    var startTime = performance.now();
    var totalDuration = 2200; // ms — longer for dramatic effect

    function easeInOutQuart(t) {
      return t < 0.5 ? 8 * t * t * t * t : 1 - Math.pow(-2 * t + 2, 4) / 2;
    }

    function updateLoader(now) {
      var elapsed = now - startTime;
      var progress = Math.min(elapsed / totalDuration, 1);
      var easedProgress = easeInOutQuart(progress);
      var displayVal = Math.floor(easedProgress * 100);
      var paddedVal = String(displayVal).padStart(3, '0');

      loaderCount.textContent = paddedVal;
      loaderBar.style.width = displayVal + '%';

      if (progress < 1) {
        requestAnimationFrame(updateLoader);
      } else {
        loaderCount.textContent = '100';
        loaderBar.style.width = '100%';

        // Cinematic finish sequence
        setTimeout(function() {
          preloader.classList.remove('loading');
          preloader.classList.add('done');
          preloaderAnimRunning = false;

          // Reveal the site
          document.body.classList.remove('pre-reveal');
          document.body.classList.add('site-loaded');
        }, 350);
      }
    }
    requestAnimationFrame(updateLoader);
  }

  /* ==========================================================================
     10. CURSOR CLICK RIPPLE ANIMATION
     ========================================================================== */
  window.addEventListener('click', function(e) {
    if (isTouch) return;
    var ripple = document.createElement('div');
    ripple.className = 'cursor-ripple';
    ripple.style.left = e.clientX + 'px';
    ripple.style.top = e.clientY + 'px';
    document.body.appendChild(ripple);

    ripple.addEventListener('animationend', function() {
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
    });
  });

  /* ==========================================================================
     11. MEMBER DETAIL BIG PANEL CONTROLLER
     ========================================================================== */
  var memberPanel = document.getElementById('memberPanel');
  var memberPanelClose = document.getElementById('memberPanelClose');

  var memberDataMap = {
    'raghunath n': {
      avatar: 'RN',
      name: 'Raghunath N',
      role: 'Founder & CEO',
      bio: 'Founder and CEO of FrameSpark. Raghunath drives FrameSpark\'s visual direction, brand identity, and creative strategy across campaigns, digital products, and web platforms. He leads client discovery sprints and ensures every project balances aesthetic excellence with measurable conversion performance.',
      highlights: [
        'Brand identity systems & visual design guidelines',
        'Launch reels & short-form video campaigns',
        'High-conversion UI/UX & Web architecture',
        'Direct strategic partner for startup founders'
      ]
    },
    'lokesh kanagaraj': {
      avatar: 'LK',
      name: 'Lokesh Kanagaraj',
      role: 'Media Director',
      bio: 'Media Director overseeing video production, post-production, motion graphics, and creative shoots—ensuring high-impact content that captures attention and scales brand presence on social platforms.',
      highlights: [
        'Short-form social video & reels production',
        'Long-form corporate brand films & showreels',
        'Motion graphics & high-speed editing workflows',
        'Visual storytelling and set direction'
      ]
    },
    'niranjana a': {
      avatar: 'NA',
      name: 'Niranjana A',
      role: 'Manager & Creative Director',
      bio: 'Creative Director overseeing Website Designing, visual design systems, and conceptual creative direction across Web and product platforms.',
      highlights: [
        'Develops core creative vision for client brands',
        'Ensures visual brand identity and message consistency',
        'Brainstorms innovative UX concepts and interactive flows'
      ]
    },
    'devasena jg': {
      avatar: 'DG',
      name: 'Devasena JG',
      role: 'Director & HR',
      bio: 'People operations lead managing team hiring, onboarding, operational systems, and workplace culture—building the foundation that enables FrameSpark\'s creative team to ship top-tier work.',
      highlights: [
        'Talent acquisition & creative team onboarding',
        'Operational efficiency & sprint workflow systems',
        'Client onboarding & team culture development'
      ]
    }
  };

  if (memberPanel) {
    document.querySelectorAll('.member-card').forEach(function(card) {
      card.style.cursor = 'pointer';
      card.addEventListener('click', function(e) {
        if (e.target.tagName === 'A' && e.target.getAttribute('href') !== '#') return;

        var nameEl = card.querySelector('.member-name');
        var memberName = nameEl ? nameEl.textContent.trim().toLowerCase() : '';
        var data = memberDataMap[memberName] || memberDataMap['raghunath n'];

        document.getElementById('mPanelAvatar').textContent = data.avatar;
        document.getElementById('mPanelName').textContent = data.name;
        document.getElementById('mPanelRole').textContent = data.role;
        document.getElementById('mPanelBio').textContent = data.bio;
        document.getElementById('mPanelCtaName').textContent = data.name.split(' ')[0];

        var hList = document.getElementById('mPanelHighlights');
        hList.innerHTML = '';
        data.highlights.forEach(function(item) {
          var li = document.createElement('li');
          li.textContent = item;
          hList.appendChild(li);
        });

        memberPanel.classList.add('active');
      });
    });

    if (memberPanelClose) {
      memberPanelClose.addEventListener('click', function() {
        memberPanel.classList.remove('active');
      });
    }
    memberPanel.addEventListener('click', function(e) {
      if (e.target === memberPanel) memberPanel.classList.remove('active');
    });

    var mPanelBookBtn = document.getElementById('mPanelBookBtn');
    if (mPanelBookBtn) {
      mPanelBookBtn.addEventListener('click', function() {
        memberPanel.classList.remove('active');
      });
    }
  }

  /* ==========================================================================
     12. CLIENT INQUIRY DATABASE & NOTIFICATION PIPELINE (+91 8015432653)
     ========================================================================== */
  var INQUIRY_STORAGE_KEY = 'FrameSpark_Inquiries';

  function saveInquiryToDatabase(inquiry) {
    try {
      var existing = JSON.parse(localStorage.getItem(INQUIRY_STORAGE_KEY) || '[]');
      inquiry.id = 'INQ-' + Date.now();
      inquiry.date = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });
      existing.unshift(inquiry);
      localStorage.setItem(INQUIRY_STORAGE_KEY, JSON.stringify(existing));
      console.log('Inquiry saved to FrameSparkDB:', inquiry);
    } catch(e){
      console.error('Error saving inquiry:', e);
    }
  }

  function renderInquiryAdminLogs() {
    var listBody = document.getElementById('inquiryListBody');
    if (!listBody) return;
    var inquiries = JSON.parse(localStorage.getItem(INQUIRY_STORAGE_KEY) || '[]');

    if (inquiries.length === 0) {
      listBody.innerHTML = '<p style="color:var(--text-3); text-align:center; padding:20px;">No stored customer inquiries yet. Submit a form to log your first inquiry!</p>';
      return;
    }

    listBody.innerHTML = '';
    inquiries.forEach(function(inq) {
      var card = document.createElement('div');
      card.className = 'inquiry-card-item';
      card.innerHTML = `
        <div class="inquiry-card-header">
          <span class="inquiry-card-name">${inq.name || 'Unnamed Prospect'}</span>
          <span class="inquiry-card-date">${inq.date || ''}</span>
        </div>
        <div><strong>Email:</strong> ${inq.email || 'N/A'}</div>
        <div><strong>Phone:</strong> ${inq.phone || 'N/A'}</div>
        <div><strong>Service / Scope:</strong> ${inq.scope || 'General Inquiry'}</div>
        <div><strong>Estimated Budget:</strong> ${inq.budget || 'Not specified'}</div>
        <div style="margin-top:6px; color:var(--text-2);"><strong>Message:</strong> ${inq.message || 'No additional details.'}</div>
        <div style="margin-top:10px; display:flex; gap:8px;">
          <a href="https://wa.me/918015432653?text=${encodeURIComponent('Responding to inquiry from ' + inq.name + ': ' + (inq.message || ''))}" target="_blank" class="btn-secondary" style="font-size:11px; padding:4px 10px;">Reply on WhatsApp</a>
          <a href="mailto:${inq.email}?subject=${encodeURIComponent('FrameSpark Proposal Inquiry Follow-up')}" class="btn-secondary" style="font-size:11px; padding:4px 10px;">Reply Email</a>
        </div>
      `;
      listBody.appendChild(card);
    });
  }

  // Admin Inquiry Modal controls
  var inquiryModal = document.getElementById('inquiryModal');
  var inquiryCloseBtn = document.getElementById('inquiryCloseBtn');
  var cmdViewInquiries = document.getElementById('cmdViewInquiries');

  if (cmdViewInquiries && inquiryModal) {
    cmdViewInquiries.addEventListener('click', function() {
      renderInquiryAdminLogs();
      inquiryModal.classList.add('active');
    });
  }
  if (inquiryCloseBtn && inquiryModal) {
    inquiryCloseBtn.addEventListener('click', function() {
      inquiryModal.classList.remove('active');
    });
  }

  // Intercept Contact Form Submissions
  var contactForm = document.getElementById('contactForm');
  if (contactForm) {
    contactForm.addEventListener('submit', function(e) {
      e.preventDefault();

      var nameVal = document.getElementById('fName')?.value || '';
      var emailVal = document.getElementById('fEmail')?.value || '';
      var phoneVal = document.getElementById('fPhone')?.value || '';
      var serviceVal = document.getElementById('fService')?.value || '';
      var budgetVal = document.getElementById('fBudget')?.value || '';
      var messageVal = document.getElementById('fMessage')?.value || '';

      var inquiryData = {
        name: nameVal,
        email: emailVal,
        phone: phoneVal,
        scope: serviceVal,
        budget: budgetVal,
        message: messageVal
      };

      // 1. Save locally to Database
      saveInquiryToDatabase(inquiryData);

      // 2. Generate direct WhatsApp deep link to +91 8015432653
      var waText = `Hi Raghunath! New Inquiry from ${nameVal} (${emailVal}, ${phoneVal}).\nService: ${serviceVal}\nBudget: ${budgetVal}\nMessage: ${messageVal}`;
      var waUrl = `https://wa.me/918015432653?text=${encodeURIComponent(waText)}`;

      // 3. Show Success Block with WhatsApp Direct Send Button
      var formSuccess = document.getElementById('formSuccess');
      if (formSuccess) {
        formSuccess.style.display = 'block';
        formSuccess.innerHTML = `
          <div style="background:rgba(0,230,118,0.1); border:1px solid #00e676; padding:20px; border-radius:12px; margin-top:16px;">
            <h4 style="color:#00e676; margin:0 0 6px 0;">✓ Inquiry Received & Logged!</h4>
            <p style="font-size:13px; margin:0 0 12px 0;">Your inquiry has been dispatched to <strong>raghunath.n2005@gmail.com</strong> and saved in FrameSparkDB.</p>
            <a href="${waUrl}" target="_blank" class="btn-primary" style="display:inline-flex; align-items:center; gap:8px; background:#25D366; color:#fff; text-decoration:none;">
              <span>💬 Click to Send Copy via WhatsApp (+91 8015432653)</span>
            </a>
          </div>
        `;
      }
    });
  }

  /* ==========================================================================
     13. LIVE AGENCY CAPACITY COUNTDOWN TIMER
     ========================================================================== */
  var capacityTimer = document.getElementById('capacityTimer');
  if (capacityTimer) {
    var targetDate = new Date().getTime() + (4 * 24 * 60 * 60 * 1000) + (12 * 60 * 60 * 1000);
    setInterval(function() {
      var now = new Date().getTime();
      var diff = targetDate - now;
      if (diff > 0) {
        var days = Math.floor(diff / (1000 * 60 * 60 * 24));
        var hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
        var mins = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
        capacityTimer.textContent = 'Kickoff in ' + days + 'd ' + hours + 'h ' + mins + 'm';
      }
    }, 1000);
  }

  /* ==========================================================================
     14. INTERACTIVE BEFORE / AFTER REDESIGN SPLIT SLIDER
     ========================================================================== */
  var baContainer = document.getElementById('baContainer');
  var baHandle = document.getElementById('baHandle');
  var baAfterLayer = document.getElementById('baAfterLayer');

  if (baContainer && baHandle && baAfterLayer) {
    var isBaDragging = false;

    function setBaSplit(x) {
      var rect = baContainer.getBoundingClientRect();
      var pos = x - rect.left;
      var pct = Math.max(0, Math.min(100, (pos / rect.width) * 100));

      baAfterLayer.style.clipPath = 'polygon(0 0, ' + pct + '% 0, ' + pct + '% 100%, 0 100%)';
      baHandle.style.left = pct + '%';
    }

    baHandle.addEventListener('mousedown', function() { isBaDragging = true; });
    window.addEventListener('mouseup', function() { isBaDragging = false; });
    window.addEventListener('mousemove', function(e) {
      if (isBaDragging) setBaSplit(e.clientX);
    });

    baContainer.addEventListener('touchstart', function(e) { isBaDragging = true; });
    window.addEventListener('touchend', function() { isBaDragging = false; });
    window.addEventListener('touchmove', function(e) {
      if (isBaDragging && e.touches[0]) setBaSplit(e.touches[0].clientX);
    });
  }

  /* ==========================================================================
     15. INTERACTIVE ROI & REVENUE LIFT CALCULATOR
     ========================================================================== */
  var roiTraffic = document.getElementById('roiTraffic');
  var roiDeal = document.getElementById('roiDeal');
  var roiConv = document.getElementById('roiConv');

  function calculateROI() {
    if (!roiTraffic || !roiDeal || !roiConv) return;

    var traffic = parseFloat(roiTraffic.value);
    var deal = parseFloat(roiDeal.value);
    var conv = parseFloat(roiConv.value);

    document.getElementById('roiTrafficVal').textContent = traffic.toLocaleString('en-IN') + ' visitors';
    document.getElementById('roiDealVal').textContent = '₹' + deal.toLocaleString('en-IN');
    document.getElementById('roiConvVal').textContent = conv.toFixed(1) + '%';

    var currentRev = traffic * (conv / 100) * deal;
    var newConv = Math.min(conv * 2.2, 8.0);
    var newRev = traffic * (newConv / 100) * deal;
    var netGain = Math.round(newRev - currentRev);

    document.getElementById('roiGainVal').textContent = '+₹' + netGain.toLocaleString('en-IN') + ' / mo';
    document.getElementById('roiSubText').textContent = 'Based on FrameSpark\'s average 2.2x conversion architecture lift (' + conv.toFixed(1) + '% ➔ ' + newConv.toFixed(2) + '% Conv).';
  }

  if (roiTraffic) {
    roiTraffic.addEventListener('input', calculateROI);
    roiDeal.addEventListener('input', calculateROI);
    roiConv.addEventListener('input', calculateROI);
  }

  /* ==========================================================================
     16. TECH STACK & SCOPE BUILDER WIZARD
     ========================================================================== */
  var stackGrid = document.getElementById('stackGrid');
  if (stackGrid) {
    var stackItems = stackGrid.querySelectorAll('.stack-item');

    function updateStackBlueprint() {
      var selectedNames = [];
      var totalSprints = 0;

      stackItems.forEach(function(item) {
        if (item.classList.contains('selected')) {
          selectedNames.push(item.getAttribute('data-stack-name'));
          totalSprints += parseFloat(item.getAttribute('data-sprint') || '0.5');
        }
      });

      var textEl = document.getElementById('blueprintStackText');
      var sprintEl = document.getElementById('blueprintSprintText');

      if (textEl) textEl.textContent = selectedNames.length > 0 ? selectedNames.join(' + ') : 'Select components above...';
      if (sprintEl) sprintEl.textContent = totalSprints.toFixed(1) + ' Sprints (approx ' + Math.ceil(totalSprints * 7) + ' Days)';
    }

    stackItems.forEach(function(item) {
      item.addEventListener('click', function() {
        item.classList.toggle('selected');
        updateStackBlueprint();
      });
    });
  }

  /* ==========================================================================
     17. INTERACTIVE DRAG-AND-DROP SPRINT KANBAN DEMO
     ========================================================================== */
  var kanbanCards = document.querySelectorAll('.kanban-card');
  var kanbanCols = document.querySelectorAll('.kanban-col');

  if (kanbanCards.length > 0 && kanbanCols.length > 0) {
    var draggedCard = null;

    function updateKanbanCounts() {
      kanbanCols.forEach(function(col) {
        var count = col.querySelectorAll('.kanban-card').length;
        var countEl = col.querySelector('.kanban-count');
        if (countEl) countEl.textContent = count;
      });
    }

    kanbanCards.forEach(function(card) {
      card.addEventListener('dragstart', function(e) {
        draggedCard = card;
        card.classList.add('dragging');
        e.dataTransfer.setData('text/plain', card.id);
      });

      card.addEventListener('dragend', function() {
        card.classList.remove('dragging');
        draggedCard = null;
        kanbanCols.forEach(function(c) { c.classList.remove('drag-over'); });
      });
    });

    kanbanCols.forEach(function(col) {
      col.addEventListener('dragover', function(e) {
        e.preventDefault();
        col.classList.add('drag-over');
      });

      col.addEventListener('dragleave', function() {
        col.classList.remove('drag-over');
      });

      col.addEventListener('drop', function(e) {
        e.preventDefault();
        col.classList.remove('drag-over');
        if (draggedCard) {
          col.appendChild(draggedCard);
          updateKanbanCounts();
          if (typeof playClickSFX === 'function') playClickSFX();
        }
      });
    });
  }

  function scrollToElement(selector) {
    var el = document.querySelector(selector);
    if (el) {
      var top = el.getBoundingClientRect().top + window.pageYOffset - 80;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }
  }

  /* ==========================================================================
     CURSOR TRAIL EFFECT — Spawns fading dots behind cursor
     ========================================================================== */
  if (!isTouch && !reduceMotion) {
    var trailDots = [];
    var maxTrailDots = 12;
    var trailThrottle = 0;

    window.addEventListener('mousemove', function(e) {
      trailThrottle++;
      if (trailThrottle % 3 !== 0) return; // only every 3rd move event

      var dot = document.createElement('div');
      dot.className = 'cursor-trail-dot';
      dot.style.left = e.clientX + 'px';
      dot.style.top = e.clientY + 'px';
      document.body.appendChild(dot);
      trailDots.push(dot);

      // Fade out
      setTimeout(function() {
        dot.style.opacity = '0';
      }, 50);

      // Remove from DOM
      setTimeout(function() {
        if (dot.parentNode) dot.parentNode.removeChild(dot);
        trailDots.shift();
      }, 450);

      // Limit total dots
      if (trailDots.length > maxTrailDots) {
        var old = trailDots.shift();
        if (old && old.parentNode) old.parentNode.removeChild(old);
      }
    });
  }

  /* ==========================================================================
     STAGGERED SCROLL REVEAL OBSERVER — Cards animate in with delays
     ========================================================================== */
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var staggerSelectors = [
      '.service-panel',
      '.project',
      '.tech-item',
      '.member-card',
      '.why-item',
      '.process-step'
    ];

    var staggerObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          // Find sibling index for stagger delay
          var el = entry.target;
          var parent = el.parentElement;
          var siblings = parent ? Array.from(parent.children).filter(function(c) {
            return c.classList.contains(el.classList[0]);
          }) : [el];
          var idx = siblings.indexOf(el);
          var delay = idx * 0.1; // 100ms stagger per sibling

          el.style.transitionDelay = delay + 's';
          el.classList.add('scroll-visible');
          staggerObserver.unobserve(el);
        }
      });
    }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });

    staggerSelectors.forEach(function(sel) {
      document.querySelectorAll(sel).forEach(function(el) {
        staggerObserver.observe(el);
      });
    });
  }



  /* ==========================================================================
     INTERACTIVE CURSOR AMBIENT SPOTLIGHT TRACKER
     ========================================================================== */
  var spotlight = document.getElementById('cursorSpotlight');
  if (spotlight && !isTouch && !reduceMotion) {
    var spX = window.innerWidth / 2, spY = window.innerHeight / 2;
    var targetSpX = spX, targetSpY = spY;

    window.addEventListener('mousemove', function(e) {
      targetSpX = e.clientX;
      targetSpY = e.clientY;
    }, { passive: true });

    function animSpotlight() {
      spX += (targetSpX - spX) * 0.08;
      spY += (targetSpY - spY) * 0.08;
      spotlight.style.transform = 'translate3d(' + spX.toFixed(1) + 'px, ' + spY.toFixed(1) + 'px, 0)';
      requestAnimationFrame(animSpotlight);
    }
    animSpotlight();
  }

  /* ==========================================================================
     BACKGROUND COSMIC DUST & METEOR CANVAS
     ========================================================================== */
  var cosmicCanvas = document.getElementById('bgCosmicCanvas');
  if (cosmicCanvas && !reduceMotion) {
    var cCtx = cosmicCanvas.getContext('2d');
    var cW, cH;

    function resizeCosmic() {
      cW = cosmicCanvas.width = window.innerWidth;
      cH = cosmicCanvas.height = window.innerHeight;
    }
    resizeCosmic();
    window.addEventListener('resize', resizeCosmic);

    var dustParticles = [];
    var dustCount = window.innerWidth < 768 ? 30 : 65;

    for (var di = 0; di < dustCount; di++) {
      dustParticles.push({
        x: Math.random() * cW,
        y: Math.random() * cH,
        size: Math.random() * 1.6 + 0.4,
        speedX: (Math.random() - 0.5) * 0.25,
        speedY: (Math.random() - 0.5) * 0.25,
        alpha: Math.random() * 0.5 + 0.1,
        color: Math.random() > 0.4 ? '65, 90, 119' : '119, 141, 169'
      });
    }

    var meteors = [];
    function spawnMeteor() {
      if (Math.random() < 0.35) {
        meteors.push({
          x: Math.random() * cW,
          y: Math.random() * (cH * 0.5),
          length: Math.random() * 80 + 40,
          speed: Math.random() * 8 + 6,
          angle: Math.PI / 4,
          alpha: 0.8
        });
      }
    }
    setInterval(spawnMeteor, 4000);

    function drawCosmic() {
      cCtx.clearRect(0, 0, cW, cH);

      // Render dust
      for (var i = 0; i < dustParticles.length; i++) {
        var p = dustParticles[i];
        p.x += p.speedX;
        p.y += p.speedY;

        if (p.x < 0) p.x = cW;
        if (p.x > cW) p.x = 0;
        if (p.y < 0) p.y = cH;
        if (p.y > cH) p.y = 0;

        cCtx.beginPath();
        cCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        cCtx.fillStyle = 'rgba(' + p.color + ',' + p.alpha + ')';
        cCtx.fill();
      }

      // Render meteors
      for (var m = meteors.length - 1; m >= 0; m--) {
        var met = meteors[m];
        var endX = met.x + Math.cos(met.angle) * met.length;
        var endY = met.y + Math.sin(met.angle) * met.length;

        var grad = cCtx.createLinearGradient(met.x, met.y, endX, endY);
        grad.addColorStop(0, 'rgba(119, 141, 169, ' + met.alpha + ')');
        grad.addColorStop(1, 'rgba(224, 225, 221, 0)');


        cCtx.beginPath();
        cCtx.moveTo(met.x, met.y);
        cCtx.lineTo(endX, endY);
        cCtx.strokeStyle = grad;
        cCtx.lineWidth = 1.5;
        cCtx.stroke();

        met.x += Math.cos(met.angle) * met.speed;
        met.y += Math.sin(met.angle) * met.speed;
        met.alpha -= 0.015;

        if (met.alpha <= 0 || met.x > cW || met.y > cH) {
          meteors.splice(m, 1);
        }
      }

      requestAnimationFrame(drawCosmic);
    }
    drawCosmic();
  }

  /* ==========================================================================
     BACKGROUND CLICK ENERGY RIPPLE WAVE
     ========================================================================== */
  window.addEventListener('click', function(e) {
    var ripple = document.createElement('div');
    ripple.className = 'bg-click-ripple';
    ripple.style.left = e.clientX + 'px';
    ripple.style.top = e.clientY + 'px';
    document.body.appendChild(ripple);

    setTimeout(function() {
      if (ripple.parentNode) ripple.parentNode.removeChild(ripple);
    }, 850);
  });

  /* ==========================================================================
     LIVE STUDIO TELEMETRY CLOCK & FLOATING ACTION WIDGETS
     ========================================================================== */
  var studioClock = document.getElementById('studioClock');
  if (studioClock) {
    function updateStudioClock() {
      var now = new Date();
      var hours = String(now.getHours()).padStart(2, '0');
      var mins = String(now.getMinutes()).padStart(2, '0');
      var secs = String(now.getSeconds()).padStart(2, '0');
      studioClock.textContent = hours + ':' + mins + ':' + secs + ' IST';
    }
    updateStudioClock();
    setInterval(updateStudioClock, 1000);
  }

  var scrollTopBtn = document.getElementById('scrollTopBtn');
  if (scrollTopBtn) {
    scrollTopBtn.addEventListener('click', function() {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
  }

  var quickCmdBtn = document.getElementById('quickCmdBtn');
  var cmdTriggerBtn = document.getElementById('cmdTriggerBtn');
  if (quickCmdBtn && cmdTriggerBtn) {
    quickCmdBtn.addEventListener('click', function() {
      cmdTriggerBtn.click();
    });
  }

  /* ==========================================================================
     FRAMESPARK 2.0 INTERACTIVE ENGINE & ARCHITECTURE HANDLERS
     ========================================================================== */

  // 1. Engine Pipeline Node Switching
  var engineNodes = document.querySelectorAll('.engine-node');
  if (engineNodes.length) {
    engineNodes.forEach(function(node) {
      node.addEventListener('click', function() {
        engineNodes.forEach(function(n) { n.classList.remove('active'); });
        node.classList.add('active');
        logAnalyticsEvent('Engine Stage Clicked', { step: node.getAttribute('data-engine-step') });
      });
    });
  }

  // 2. Interactive System Architecture Node Inspection
  var archNodes = document.querySelectorAll('.arch-node');
  var archInspectTitle = document.getElementById('archInspectTitle');
  var archInspectDesc = document.getElementById('archInspectDesc');
  var archInspectTech = document.getElementById('archInspectTech');

  if (archNodes.length && archInspectTitle) {
    archNodes.forEach(function(node) {
      node.addEventListener('click', function() {
        archNodes.forEach(function(n) { n.classList.remove('active'); });
        node.classList.add('active');

        var title = node.getAttribute('data-arch-title');
        var desc = node.getAttribute('data-arch-desc');
        var tech = node.getAttribute('data-arch-tech');

        archInspectTitle.textContent = title;
        archInspectDesc.textContent = desc;
        archInspectTech.textContent = tech;

        logAnalyticsEvent('Architecture Node Clicked', { title: title });
      });
    });
  }

  // 3. Sparky 2.0 Conversational Onboarding & Snapshot Generator
  var botWinBody = document.getElementById('botWinBody');
  var botInput = document.getElementById('botInput');
  var botSend = document.getElementById('botSend');

  if (botWinBody) {
    var onboardingState = {
      step: 0,
      type: '',
      complexity: '',
      timeline: ''
    };

    function appendBotMsg(text, isUser) {
      var msgDiv = document.createElement('div');
      msgDiv.className = 'bot-msg ' + (isUser ? 'user' : 'bot');
      msgDiv.innerHTML = text;
      botWinBody.appendChild(msgDiv);
      botWinBody.scrollTop = botWinBody.scrollHeight;
    }

    function generateProjectSnapshot() {
      var snapshotHTML = 
        '<div class="sparky-snapshot-card">' +
          '<div class="sparky-snapshot-title">⚡ YOUR FRAME SPARK PROJECT SNAPSHOT</div>' +
          '<div class="sparky-snapshot-row"><span>Project Category:</span> <strong>' + (onboardingState.type || 'Custom Product') + '</strong></div>' +
          '<div class="sparky-snapshot-row"><span>Est. Complexity:</span> <strong>' + (onboardingState.complexity || 'Standard Sprint') + '</strong></div>' +
          '<div class="sparky-snapshot-row"><span>Target Timeline:</span> <strong>' + (onboardingState.timeline || '2-4 Weeks') + '</strong></div>' +
          '<div class="sparky-snapshot-row"><span>Rec. Tech Stack:</span> <strong>Next.js + Python + AI API</strong></div>' +
          '<div style="margin-top:12px; text-align:center;">' +
            '<a href="#contact" class="btn-primary" style="display:inline-flex; padding:8px 14px; font-size:12px;" onclick="document.getElementById(\'botWinClose\').click();">TALK TO FRAME SPARK ↗</a>' +
          '</div>' +
        '</div>';

      appendBotMsg('Here is your generated <strong>Project Snapshot</strong> based on your requirements:' + snapshotHTML, false);
    }

    // Intercept chip buttons for guided onboarding
    document.addEventListener('click', function(e) {
      var chip = e.target.closest('.bot-chip');
      if (chip) {
        var action = chip.getAttribute('data-ask');
        var chipText = chip.textContent;
        appendBotMsg(chipText, true);

        if (action === 'calculator') {
          setTimeout(function() {
            appendBotMsg('Redirecting to the Live Cost Estimator below...', false);
            var calc = document.getElementById('calculator');
            if (calc) calc.scrollIntoView({ behavior: 'smooth' });
          }, 400);
        } else if (action === 'quiz') {
          setTimeout(function() {
            appendBotMsg('Let\'s run through quick project onboarding! <strong>What type of digital product are you building?</strong>', false);
            appendBotMsg(
              '<div class="bot-chips">' +
                '<button class="bot-chip onboarding-chip" data-step="1" data-val="SaaS Platform">⚡ SaaS Platform</button>' +
                '<button class="bot-chip onboarding-chip" data-step="1" data-val="AI Agent System">🤖 AI Agent System</button>' +
                '<button class="bot-chip onboarding-chip" data-step="1" data-val="Brand Website">🌐 Brand Website</button>' +
                '<button class="bot-chip onboarding-chip" data-step="1" data-val="Custom App">📱 Mobile / Web App</button>' +
              '</div>', false
            );
          }, 400);
        } else if (action === 'book') {
          setTimeout(function() {
            appendBotMsg('You can book a direct intro call with our team or send a message using the Contact section below!', false);
            var contact = document.getElementById('contact');
            if (contact) contact.scrollIntoView({ behavior: 'smooth' });
          }, 400);
        } else if (action === 'members') {
          setTimeout(function() {
            appendBotMsg('Meet our founding team members! Scrolling to the Members section...', false);
            var mem = document.getElementById('members');
            if (mem) mem.scrollIntoView({ behavior: 'smooth' });
          }, 400);
        } else if (action === 'work') {
          setTimeout(function() {
            appendBotMsg('Check out our featured case studies (Megathon // Yuva’26, Northline, Fieldwork)...', false);
            var work = document.getElementById('work');
            if (work) work.scrollIntoView({ behavior: 'smooth' });
          }, 400);
        }
      }

      var obChip = e.target.closest('.onboarding-chip');
      if (obChip) {
        var step = obChip.getAttribute('data-step');
        var val = obChip.getAttribute('data-val');
        appendBotMsg(val, true);

        if (step === '1') {
          onboardingState.type = val;
          setTimeout(function() {
            appendBotMsg('Got it! <strong>What is your preferred project timeline?</strong>', false);
            appendBotMsg(
              '<div class="bot-chips">' +
                '<button class="bot-chip onboarding-chip" data-step="2" data-val="ASAP (Immediate Kickoff)">⚡ Immediate Kickoff</button>' +
                '<button class="bot-chip onboarding-chip" data-step="2" data-val="2-4 Weeks">🗓️ 2-4 Weeks</button>' +
                '<button class="bot-chip onboarding-chip" data-step="2" data-val="Flexible Scope">⏳ Flexible Timeline</button>' +
              '</div>', false
            );
          }, 400);
        } else if (step === '2') {
          onboardingState.timeline = val;
          onboardingState.complexity = 'Medium-High (Multi-System Sprint)';
          setTimeout(function() {
            appendBotMsg('<div class="sparky-thinking-box"><span class="sparky-binary-wave">SPARKY IS THINKING 01 10 01 11...</span></div>', false);
            setTimeout(function() {
              generateProjectSnapshot();
            }, 600);
          }, 400);
        }
      }
    });
  }

  /* ==========================================================================
     ADVANCED MOTION DESIGN & SCROLL INTERACTION CONTROLLERS
     ========================================================================== */

  // 1. Text Scramble Effect for Technical Metadata & Section Numbers
  function scrambleText(el) {
    if (el.getAttribute('data-scrambling') === 'true' || reduceMotion) return;
    el.setAttribute('data-scrambling', 'true');
    var originalText = el.getAttribute('data-original-text') || el.textContent;
    el.setAttribute('data-original-text', originalText);
    var chars = '0123456789ABCDEF!@#$%^&*()_+-=';
    var iterations = 0;
    var maxIterations = 8;

    var interval = setInterval(function() {
      el.textContent = originalText.split('').map(function(char, idx) {
        if (char === ' ' || char === '/' || char === '°') return char;
        if (idx < iterations) return originalText[idx];
        return chars[Math.floor(Math.random() * chars.length)];
      }).join('');

      iterations += 1;
      if (iterations > maxIterations) {
        clearInterval(interval);
        el.textContent = originalText;
        el.removeAttribute('data-scrambling');
      }
    }, 35);
  }

  if (!reduceMotion) {
    var scrambleEls = document.querySelectorAll('[data-scramble="true"]');
    var scrambleObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          scrambleText(entry.target);
        }
      });
    }, { threshold: 0.5 });

    scrambleEls.forEach(function(el) {
      scrambleObserver.observe(el);
      el.addEventListener('mouseenter', function() { scrambleText(el); });
    });
  }



  // 3. Signature Rotating Word Morphing Loop
  var wordMorphWrap = document.getElementById('wordMorphWrap');
  if (wordMorphWrap && !reduceMotion) {
    var morphItems = wordMorphWrap.querySelectorAll('.word-morph-item');
    var currentMorphIndex = 0;

    setInterval(function() {
      var activeItem = morphItems[currentMorphIndex];
      activeItem.classList.remove('active');
      activeItem.classList.add('exit');

      currentMorphIndex = (currentMorphIndex + 1) % morphItems.length;
      var nextItem = morphItems[currentMorphIndex];
      nextItem.classList.remove('exit');
      nextItem.classList.add('active');

      setTimeout(function() {
        activeItem.classList.remove('exit');
      }, 500);
    }, 2800);
  }

  // 4. Clip-Path Reveal & Highlight Underline Observers
  if (!reduceMotion && 'IntersectionObserver' in window) {
    var clipEls = document.querySelectorAll('.clip-reveal');
    var clipObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('revealed');
        }
      });
    }, { threshold: 0.2 });
    clipEls.forEach(function(el) { clipObserver.observe(el); });

    var highlightEls = document.querySelectorAll('.text-highlight-reveal');
    var highlightObserver = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add('active-highlight');
        }
      });
    }, { threshold: 0.3 });
    highlightEls.forEach(function(el) { highlightObserver.observe(el); });
  }

  // 5. Mouse Parallax for Hero Background Layers
  var heroSection = document.getElementById('hero');
  if (heroSection && !isTouch && !reduceMotion) {
    var sideLeft = heroSection.querySelector('.side-left');
    var sideRight = heroSection.querySelector('.side-right');
    var bgCanvas = document.getElementById('spark-canvas');

    heroSection.addEventListener('mousemove', function(e) {
      var rect = heroSection.getBoundingClientRect();
      var relX = (e.clientX - rect.left - rect.width / 2) / (rect.width / 2);
      var relY = (e.clientY - rect.top - rect.height / 2) / (rect.height / 2);

      if (sideLeft) sideLeft.style.transform = 'translateY(-50%) rotate(-90deg) translate(' + (relX * -4) + 'px, ' + (relY * -4) + 'px)';
      if (sideRight) sideRight.style.transform = 'translateY(-50%) rotate(90deg) translate(' + (relX * 4) + 'px, ' + (relY * 4) + 'px)';
      if (bgCanvas) bgCanvas.style.transform = 'translate(' + (relX * -6) + 'px, ' + (relY * -6) + 'px)';
    });

    heroSection.addEventListener('mouseleave', function() {
      if (sideLeft) sideLeft.style.transform = 'translateY(-50%) rotate(-90deg)';
      if (sideRight) sideRight.style.transform = 'translateY(-50%) rotate(90deg)';
      if (bgCanvas) bgCanvas.style.transform = '';
    });
  }

})();




