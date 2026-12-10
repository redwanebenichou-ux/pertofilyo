/**
 * Transparent mockup helpers — SVG frame + screenshot image inside
 * Mirrors Ahmed's Figma transparent PNG mockups
 */
window.RED1_MOCKUPS = {
  laptopFrame: '/assets/images/devices/laptop-frame.svg',
  phoneFrame: '/assets/images/devices/phone-frame.svg',

  renderLaptop(src, alt = 'Laptop screenshot') {
    return `
      <div class="mockup mockup-laptop" style="aspect-ratio: 1000/620;">
        <img class="shot" src="${src}" alt="${alt}" loading="lazy" />
        <img class="frame" src="${this.laptopFrame}" alt="Laptop frame" />
      </div>
    `;
  },

  renderPhone(src, alt = 'Phone screenshot') {
    return `
      <div class="mockup mockup-phone" style="aspect-ratio: 400/820;">
        <img class="shot" src="${src}" alt="${alt}" loading="lazy" />
        <img class="frame" src="${this.phoneFrame}" alt="Phone frame" />
      </div>
    `;
  },

  // Ahmed-style overlapping laptop+phone showcase
  renderShowcase(project) {
    const laptop = project.desktop_image || project.laptop_image;
    const phone = project.mobile_image || project.phone_image;
    if (!laptop && !phone) return '';
    if (laptop && !phone) return this.renderLaptop(laptop);
    if (!laptop && phone) return this.renderPhone(phone);
    // Overlapping geometry (Ahmed: laptop 95.74% size, phone 21.52%×73.55% at 79%/9.86%)
    return `
      <div class="showcase-visual showcase-laptop showcase-phone" style="aspect-ratio: 5947/3592; position: relative;">
        <div class="mockup mockup-laptop" style="position: absolute; left: 2.12%; top: 2.12%; width: 95.74%; height: 95.74%;">
          <img class="shot" src="${laptop}" alt="Laptop screenshot" loading="lazy" />
          <img class="frame" src="${this.laptopFrame}" alt="Laptop frame" />
        </div>
        <div class="mockup mockup-phone" style="position: absolute; left: 79%; top: 9.86%; width: 21.52%; height: 73.55%;">
          <img class="shot" src="${phone}" alt="Phone screenshot" loading="lazy" />
          <img class="frame" src="${this.phoneFrame}" alt="Phone frame" />
        </div>
        <div class="showcase-glow" aria-hidden="true"></div>
        <div class="showcase-shadow" aria-hidden="true"></div>
      </div>
    `;
  },

  // Designs case studies (three phones or two laptops)
  renderDesignShowcase(design) {
    const type = design.platform_type || 'mobile';
    const images = type === 'web' ? (design.laptop_mockups || []) : (design.phone_mockups || []);
    if (images.length === 0) return '';
    if (type === 'web' && images.length >= 2) {
      // Dual laptop overlap (Ahmed: left 74.4%×80.4%, right 62%×72%)
      return `
        <div class="dual-laptops" style="aspect-ratio: 8787/4909; position: relative; max-width: 560px; margin-inline: auto;">
          <div class="mockup mockup-laptop" style="position: absolute; left: 0%; top: 0%; width: 74.4%; height: 80.4%;">
            <img class="shot" src="${images[0]}" alt="Web design 1" loading="lazy" />
            <img class="frame" src="${this.laptopFrame}" alt="Laptop frame" />
          </div>
          <div class="mockup mockup-laptop" style="position: absolute; left: 38%; top: 8%; width: 62%; height: 72%;">
            <img class="shot" src="${images[1]}" alt="Web design 2" loading="lazy" />
            <img class="frame" src="${this.laptopFrame}" alt="Laptop frame" />
          </div>
          <div class="showcase-glow" aria-hidden="true"></div>
          <div class="showcase-shadow" aria-hidden="true"></div>
        </div>
      `;
    }
    // Mobile: three fanned phones (Ahmed: left -10°, center front, right +10°)
    const phone1 = images[0] || '';
    const phone2 = images[1] || '';
    const phone3 = images[2] || '';
    return `
      <div class="three-phones" style="aspect-ratio: 1.14/1; position: relative; max-width: 500px; margin-inline: auto;">
        ${phone1 ? `<div class="mockup mockup-phone" style="position: absolute; left: 0%; top: 8%; width: 52%; transform: rotate(-10deg); z-index: 1;">
                      <img class="shot" src="${phone1}" alt="Mobile design 1" loading="lazy" />
                      <img class="frame" src="${this.phoneFrame}" alt="Phone frame" />
                    </div>` : ''}
        ${phone2 ? `<div class="mockup mockup-phone" style="position: absolute; left: 22%; top: 0%; width: 56%; z-index: 2;">
                      <img class="shot" src="${phone2}" alt="Mobile design 2" loading="lazy" />
                      <img class="frame" src="${this.phoneFrame}" alt="Phone frame" />
                    </div>` : ''}
        ${phone3 ? `<div class="mockup mockup-phone" style="position: absolute; left: 48%; top: 8%; width: 52%; transform: rotate(10deg); z-index: 1;">
                      <img class="shot" src="${phone3}" alt="Mobile design 3" loading="lazy" />
                      <img class="frame" src="${this.phoneFrame}" alt="Phone frame" />
                    </div>` : ''}
        <div class="showcase-glow" aria-hidden="true"></div>
        <div class="showcase-shadow" aria-hidden="true"></div>
      </div>
    `;
  }
};
