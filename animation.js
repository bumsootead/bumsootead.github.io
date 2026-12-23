fetch('about.html').catch(() => {});
function blackhole(element) {
    const container = document.querySelector(element);
    const h = container.offsetHeight;
    const w = container.offsetWidth;
    let cw = w;
    let ch = h;

    const maxorbit = 150; // distance from center
    const centery = ch / 2;
    const centerx = cw / 2;
    let pointerX = -10000, pointerY = -10000;
    container.addEventListener('pointermove', (event) => {
        const bounds = container.getBoundingClientRect();
        pointerX = event.clientX - bounds.left;
        pointerY = event.clientY - bounds.top;
    });
    container.addEventListener('pointerleave', () => { pointerX = -10000; pointerY = -10000; });




    // Background drifting pixels (covers whole page)
    const bgPixels = [];
    const BG_COUNT = 1800;
    for (let i = 0; i < BG_COUNT; i++) {
        bgPixels.push({
            x: Math.random() * cw,
            y: Math.random() * ch,
            vx: (Math.random() - 0.5) * 0.35,
            vy: (Math.random() - 0.5) * 0.35,
            a: Math.random() * 0.8 + 0.1,
            // match size with orbit particles
            r: Math.random() * 0.8 + 0.2

        });
    }


    const startTime = new Date().getTime();
    let currentTime = 0;

    const stars = [];
    let collapse = false; // if hovered
    let expanse = false; // if clicked
    let returning = false; // if particles are returning to orbit

    // Create canvas
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    container.appendChild(canvas);
    const context = canvas.getContext("2d");

    context.globalCompositeOperation = "multiply";

    function setDPI(canvas, dpi) {
        // Set up CSS size if it's not set up already
        if (!canvas.style.width)
            canvas.style.width = canvas.width + 'px';
        if (!canvas.style.height)
            canvas.style.height = canvas.height + 'px';

        const scaleFactor = dpi / 96;
        canvas.width = Math.ceil(canvas.width * scaleFactor);
        canvas.height = Math.ceil(canvas.height * scaleFactor);
        const ctx = canvas.getContext('2d');
        ctx.scale(scaleFactor, scaleFactor);
    }

    function rotate(cx, cy, x, y, angle) {
        const radians = angle;
        const cos = Math.cos(radians);
        const sin = Math.sin(radians);
        const nx = (cos * (x - cx)) + (sin * (y - cy)) + cx;
        const ny = (cos * (y - cy)) - (sin * (x - cx)) + cy;
        return [nx, ny];
    }

    setDPI(canvas, 192);

    function wrap(v, max) {
        if (v < 0) return v + max;
        if (v >= max) return v - max;
        return v;
    }

    class Star {
        constructor() {

            // Get a weighted random number, so that the majority of stars will form in the center of the orbit
            const rands = [];
            rands.push(Math.random() * (maxorbit / 2) + 1);
            rands.push(Math.random() * (maxorbit / 2) + maxorbit);

            this.orbital = 40 + Math.sqrt(Math.random()) * (Math.hypot(cw, ch) / 2 - 40);

            this.x = centerx; // All of these stars are at the center x position at all times
            this.y = centery + this.orbital; // Set Y position starting at the center y + the position in the orbit

            this.yOrigin = centery + this.orbital; // this is used to track the particles origin

            this.speed = (Math.floor(Math.random() * 2.5) + 1.5) * Math.PI / 180 * 0.5; // The rate at which this star will orbit
            this.rotation = 0; // current Rotation
            this.startRotation = (Math.floor(Math.random() * 360) + 1) * Math.PI / 180; // Starting rotation

            this.id = stars.length; // This will be used when expansion takes place

            this.collapseBonus = this.orbital - (maxorbit * 0.7); // This "bonus" is used to randomly place some stars outside of the blackhole on hover
            if (this.collapseBonus < 0) { // if the collapse "bonus" is negative
                this.collapseBonus = 0; // set it to 0, this way no stars will go inside the blackhole
            }

            this.color = 'rgba(255,255,255,' + Math.max(0.18, 0.8 - this.orbital / Math.hypot(cw, ch)) + ')'; // Color the star white, but make it more transparent the further out it is generated

            this.hoverPos = centery + (maxorbit / 2) + this.collapseBonus; // Where the star will go on hover of the blackhole
            this.expansePos = centery + (this.id % 100) * -10 + (Math.floor(Math.random() * 20) + 1); // Where the star will go when expansion takes place

            this.prevR = this.startRotation;
            this.prevX = this.x;
            this.prevY = this.y;

            // Store original position for returning
            this.originalY = this.yOrigin;

            stars.push(this);
        }

        draw() {
            if (!expanse && !returning) {
                this.rotation = this.startRotation + (currentTime * this.speed);
                if (!collapse) { // not hovered
                    if (this.y > this.yOrigin) {
                        this.y -= 2.5;
                    }
                    if (this.y < this.yOrigin - 4) {
                        this.y += (this.yOrigin - this.y) / 10;
                    }
                } else { // on hover
                    this.trail = 1;
                    if (this.y > this.hoverPos) {
                        this.y -= (this.hoverPos - this.y) / -5;
                    }
                    if (this.y < this.hoverPos - 4) {
                        this.y += 2.5;
                    }
                }
            } else if (expanse && !returning) {
                this.rotation = this.startRotation + (currentTime * (this.speed / 2));
                if (this.y > this.expansePos) {
                    this.y -= Math.floor(this.expansePos - this.y) / -80; // Slower expansion for better visibility
                }
            } else if (returning) {
                // Returning to original orbit slowly
                this.rotation = this.startRotation + (currentTime * this.speed);
                if (Math.abs(this.y - this.originalY) > 2) {
                    this.y += (this.originalY - this.y) / 50; // Much slower return
                } else {
                    this.y = this.originalY;
                    this.yOrigin = this.originalY;
                }
            }

            context.save();
            if (!expanse) {
                const screenPos = rotate(centerx, centery, this.x, this.y, -this.rotation);
                const dx = screenPos[0] - pointerX, dy = screenPos[1] - pointerY;
                const distance = Math.hypot(dx, dy);
                if (distance > 0 && distance < 140) {
                    const strength = (1 - distance / 140) * 30;
                    context.translate(dx / distance * strength, dy / distance * strength);
                }
            }
            context.fillStyle = this.color;
            context.strokeStyle = this.color;
            context.beginPath();
            const oldPos = rotate(centerx, centery, this.prevX, this.prevY, -this.prevR);
            context.moveTo(oldPos[0], oldPos[1]);
            context.translate(centerx, centery);

            context.rotate(this.rotation);
            context.translate(-centerx, -centery);

            context.lineTo(this.x, this.y);
            context.stroke();
            context.restore();


            this.prevR = this.rotation;

            this.prevX = this.x;
            this.prevY = this.y;
        }
    }

    // Event listeners
    const centerHover = document.querySelector('.centerHover');
    centerHover.innerHTML = '<div class="entryCircle"></div>';
    centerHover.setAttribute('role', 'button');
    centerHover.setAttribute('aria-label', 'Open portfolio');
    centerHover.tabIndex = 0;
    const entryStyle = document.createElement('style');
    entryStyle.textContent = '.centerHover { width: 64px; height: 64px; margin: -32px 0 0 -32px; display: flex; align-items: center; justify-content: center; } .centerHover.open { display: none; } .entryCircle { width: 42px; height: 42px; box-sizing: border-box; border: 1px solid rgba(255,255,255,.4); border-radius: 50%; background: #111; box-shadow: 0 0 16px rgba(255,255,255,.1); animation: entryFloat 3s ease-in-out infinite; transition: border-color .3s, box-shadow .3s; } .centerHover:hover .entryCircle, .centerHover:focus-visible .entryCircle { border-color: #ddd; box-shadow: 0 0 20px rgba(255,255,255,.25); } @keyframes entryFloat { 0%,100% { transform: translateY(-2px); } 50% { transform: translateY(2px); } } @media (prefers-reduced-motion: reduce) { .entryCircle { animation: none; } }';
    document.head.appendChild(entryStyle);
    centerHover.addEventListener('keydown', function(event) { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); this.click(); } });
    centerHover.addEventListener('click', function() { if (expanse) return; collapse = false; expanse = true; returning = false; this.classList.add('open'); setTimeout(() => { document.body.classList.add('fade-out'); setTimeout(() => { window.location.href = 'about.html'; }, 900); }, 2500); });
    
    centerHover.addEventListener('mouseover', function() {
        if (expanse === false) {
            collapse = true;
        }
    });

    centerHover.addEventListener('mouseout', function() {
        if (expanse === false) {
            collapse = false;
        }
    });

    // Animation loop
    function loop() {
        const now = new Date().getTime();
        currentTime = (now - startTime) / 50;

        context.fillStyle = 'rgba(25,25,25,0.2)'; // somewhat clear the context, this way there will be trails behind the stars
        context.fillRect(0, 0, cw, ch);

        // Draw/update background pixels (random flow)
        for (let i = 0; i < bgPixels.length; i++) {
            const p = bgPixels[i];
            p.x = wrap(p.x + p.vx, cw);
            p.y = wrap(p.y + p.vy, ch);

            // slight random jitter so it feels more alive
            if (Math.random() < 0.25) {
                p.vx += (Math.random() - 0.5) * 0.05;
                p.vy += (Math.random() - 0.5) * 0.05;
            }

            // soft speed clamp
            p.vx = Math.max(-0.6, Math.min(0.6, p.vx));
            p.vy = Math.max(-0.6, Math.min(0.6, p.vy));

            context.fillStyle = `rgba(255,255,255,${p.a})`;
            context.fillRect(p.x, p.y, p.r, p.r);
        }

        for (let i = 0; i < stars.length; i++) { // For each star
            if (stars[i] !== undefined) {
                stars[i].draw(); // Draw it
            }
        }

        requestAnimationFrame(loop);

    }

    function init() {
        context.fillStyle = 'rgba(25,25,25,1)'; // Initial clear of the canvas
        context.fillRect(0, 0, cw, ch);
        for (let i = 0; i < 2500; i++) { // create 2500 stars
            new Star();
        }
        loop();
    }

    init();
}

// Initialize when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    blackhole('#blackhole');

    // Fade the page in once everything is set up
    requestAnimationFrame(() => {
        document.body.classList.add('fade-in');
    });
});
