/**
 * environment.js - Environmental Storytelling System (Week 4)
 * 
 * Provides unique decorations per area, seasonal events,
 * character-specific preferences, and visual narrative elements.
 */

(function() {
  "use strict";

  // ── Area Definitions ─────────────────────────────────────────
  const AREAS = {
    main_floor: {
      id: 'main_floor',
      name: 'Main Floor',
      mood: 'welcoming',
      color_temp: 'warm',
      decorations: ['coffee_bar', 'pastry_case', 'windows_seat', 'book_shelf'],
      ambient_particles: ['dust', 'light_glow'],
      character_preferences: {
        student: 'quiet_corner',
        business_person: 'counter_seat',
        elderly: 'window_seat'
      }
    },
    quiet_corner: {
      id: 'quiet_corner',
      name: 'Quiet Corner',
      mood: 'cozy',
      color_temp: 'soft',
      decorations: ['book_stack', 'plants', 'candle', 'soft_lamp'],
      ambient_particles: ['dust_motes'],
      character_preferences: {
        elderly: 'preferred',
        student: 'study_spot'
      }
    },
    window_area: {
      id: 'window_area',
      name: 'Window Area',
      mood: 'bright',
      color_temp: 'cool',
      decorations: ['window_view', 'small_table', 'herbs', 'curtains'],
      ambient_particles: ['light_rays'],
      character_preferences: {
        elderly: 'enjoy_view',
        student: 'daylight'
      }
    },
    counter: {
      id: 'counter',
      name: 'Counter Zone',
      mood: 'energetic',
      color_temp: 'warm',
      decorations: ['espresso_machine', 'cup_display', 'menu_board', 'tip_jar'],
      ambient_particles: ['steam', 'sparkle'],
      character_preferences: {
        business_person: 'quick_service'
      }
    }
  };

  // ── Seasonal Events ──────────────────────────────────────────
  const SEASONS = {
    spring: {
      id: 'spring',
      name: 'Spring',
      color_palette: ['cherry_blossom', 'fresh_green', 'pastel_pink'],
      decorations: ['cherry_branch', 'spring_flowers', 'easter_decor'],
      ambient_effects: ['petal_fall', 'breeze'],
      special_drinks: ['sakura_latte', 'matcha_spring'],
      customer_mood: 1.1  // happier in spring
    },
    summer: {
      id: 'summer',
      name: 'Summer',
      color_palette: ['bright_yellow', 'sky_blue', 'coral'],
      decorations: ['sunflowers', 'beach_decor', 'summer_bunting'],
      ambient_effects: ['heat_shimmer', 'breeze'],
      special_drinks: ['iced_coffee', 'smoothie_bowl'],
      customer_mood: 1.05
    },
    autumn: {
      id: 'autumn',
      name: 'Autumn',
      color_palette: ['burnt_orange', 'golden_brown', 'deep_red'],
      decorations: ['fall_leaves', 'pumpkin_decor', 'harvest_display'],
      ambient_effects: ['leaf_fall', 'cozy_glow'],
      special_drinks: ['pumpkin_spice', 'maple_latte'],
      customer_mood: 1.08
    },
    winter: {
      id: 'winter',
      name: 'Winter',
      color_palette: ['ice_blue', 'white', 'silver'],
      decorations: ['christmas_decor', 'snowflakes', 'winter_garland'],
      ambient_effects: ['snow_fall', 'frost_edges'],
      special_drinks: ['hot_chocolate', 'gingerbread_latte'],
      customer_mood: 1.02
    }
  };

  // ── Narrative Elements ────────────────────────────────────────
  const STORY_ELEMENTS = {
    regular_customer: {
      id: 'regular_customer',
      trigger: 'customer_visits_5_times',
      reward: 'special_name_tag',
      visual: 'golden_star_badge'
    },
    loyalty_milestone: {
      id: 'loyalty_milestone',
      trigger: 'customer_visits_20_times',
      reward: 'free_upgrade',
      visual: 'customer_portrait_on_wall'
    },
    seasonal_tradition: {
      id: 'seasonal_tradition',
      trigger: 'first_visit_in_season',
      reward: 'seasonal_welcome',
      visual: 'seasonal_greeting'
    },
    community_board: {
      id: 'community_board',
      trigger: 'achievement_unlocked',
      reward: 'achievement_display',
      visual: 'cork_board_post'
    }
  };

  // ── Wall Decorations (Phase 2: Environmental Storytelling) ──
  const WALL_DECORATIONS = {
    art: [
      { id: 'coffee_abstract', name: 'Coffee Abstract', style: 'abstract', colors: ['#8B475D', '#6B8CA0'] },
      { id: 'latte_art', name: 'Latte Art', style: 'realistic', colors: ['#F5E6D3', '#8B6F47'] },
      { id: 'cityscape', name: 'City View', style: 'landscape', colors: ['#6B8CA0', '#8BA8B8'] },
    ],
    shelves: [
      { id: 'book_display', name: 'Book Display', items: ['books', 'plant', 'cup'] },
      { id: 'coffee_display', name: 'Coffee Display', items: ['bags', 'cups', 'grinder'] },
      { id: 'decorative', name: 'Decorative Shelf', items: ['plant', 'candle', 'art'] },
    ],
    clocks: [
      { id: 'vintage_clock', name: 'Vintage Clock', style: 'ornate' },
      { id: 'modern_clock', name: 'Modern Clock', style: 'minimal' },
    ],
    mirrors: [
      { id: 'round_mirror', name: 'Round Mirror', shape: 'circular' },
      { id: 'rectangular_mirror', name: 'Rectangular Mirror', shape: 'rectangular' },
    ]
  };

  // ── Floor Details (Phase 2) ─────────────────────────────────
  const FLOOR_DETAILS = {
    rugs: [
      { id: 'welcome_rug', name: 'Welcome Rug', position: 'entrance', color: '#8B475D' },
      { id: 'quiet_rug', name: 'Quiet Corner Rug', position: 'quiet_area', color: '#6B8CA0' },
      { id: 'counter_rug', name: 'Counter Rug', position: 'counter', color: '#7A9B76' },
    ],
    wear_patterns: [
      { id: 'counter_wear', name: 'Counter Area Wear', position: 'near_counter' },
      { id: 'door_wear', name: 'Doorway Wear', position: 'entrance' },
    ]
  };

  // ── Corner Decorations (Phase 2) ────────────────────────────
  const CORNER_DECORATIONS = {
    plants: [
      { id: 'corner_plant_large', name: 'Large Corner Plant', type: 'fern' },
      { id: 'corner_plant_small', name: 'Small Corner Plant', type: 'succulent' },
    ],
    books: [
      { id: 'book_corner', name: 'Book Corner', items: ['stack', 'reading_light'] },
    ],
    coffee_bags: [
      { id: 'coffee_bag_display', name: 'Coffee Bag Display', bags: 3 },
    ]
  };

  // ── Area State ────────────────────────────────────────────────
  let currentAreas = {};
  let activeSeason = 'autumn';
  let narrativeProgress = {};
  let areaDecorations = {};

  // ── Initialize Areas ──────────────────────────────────────────
  function initAreas() {
    for (const [key, area] of Object.entries(AREAS)) {
      currentAreas[key] = {
        ...area,
        decorationState: {},
        occupancy: 0,
        moodModifier: 1.0
      };
    }
    updateSeasonalDecorations();
  }

  // ── Update Seasonal Decorations ───────────────────────────────
  function updateSeasonalDecorations() {
    const season = SEASONS[activeSeason];
    if (!season) return;

    for (const areaKey of Object.keys(currentAreas)) {
      const area = currentAreas[areaKey];
      area.seasonalDecorations = season.decorations.slice();
      area.seasonalEffects = season.ambient_effects.slice();
      area.moodModifier = season.customer_mood;
    }
  }

  // ── Set Season ─────────────────────────────────────────────────
  function setSeason(seasonId) {
    if (SEASONS[seasonId]) {
      activeSeason = seasonId;
      updateSeasonalDecorations();
      return true;
    }
    return false;
  }

  // ── Get Current Season ─────────────────────────────────────────
  function getCurrentSeason() {
    return SEASONS[activeSeason];
  }

  // ── Register Customer Visit ────────────────────────────────────
  function registerCustomerVisit(customerType) {
    // Find appropriate area for this customer type
    let preferredArea = null;
    for (const [key, area] of Object.entries(currentAreas)) {
      if (area.character_preferences[customerType]) {
        preferredArea = key;
        break;
      }
    }

    if (preferredArea) {
      currentAreas[preferredArea].occupancy++;
      narrativeProgress[customerType + '_visits'] = 
        (narrativeProgress[customerType + '_visits'] || 0) + 1;
    }

    // Check narrative triggers
    checkNarrativeTriggers(customerType);
  }

  // ── Check Narrative Triggers ───────────────────────────────────
  function checkNarrativeTriggers(customerType) {
    const visits = narrativeProgress[customerType + '_visits'] || 0;
    
    if (visits === 5) {
      triggerNarrativeEvent('regular_customer', customerType);
    }
    if (visits === 20) {
      triggerNarrativeEvent('loyalty_milestone', customerType);
    }
  }

  // ── Trigger Narrative Event ────────────────────────────────────
  function triggerNarrativeEvent(eventId, context) {
    const event = STORY_ELEMENTS[eventId];
    if (event) {
      console.log(`🎭 Narrative Event: ${eventId} triggered for ${context}`);
      // Could trigger visual effects, notifications, or special decorations
      return event;
    }
    return null;
  }

  // ── Get Area Info ──────────────────────────────────────────────
  function getArea(areaId) {
    return currentAreas[areaId];
  }

  // ── Get All Areas ──────────────────────────────────────────────
  function getAllAreas() {
    return currentAreas;
  }

  // ── Get Area Decoration State ──────────────────────────────────
  function getAreaDecorationState(areaId) {
    return areaDecorations[areaId] || [];
  }

  // ── Update Area Decoration ─────────────────────────────────────
  function updateAreaDecoration(areaId, decorationId, state) {
    if (!areaDecorations[areaId]) {
      areaDecorations[areaId] = [];
    }
    
    const existingIndex = areaDecorations[areaId].findIndex(d => d.id === decorationId);
    if (existingIndex >= 0) {
      areaDecorations[areaId][existingIndex].state = state;
    } else {
      areaDecorations[areaId].push({ id: decorationId, state: state });
    }
  }

  // ── Get Corner Decoration ────────────────────────────────────
  function getCornerDecoration(id) {
    for (const category of Object.values(CORNER_DECORATIONS)) {
      const found = category.find(d => d.id === id);
      if (found) return found;
    }
    return null;
  }

  // ── Get Wall Decoration ──────────────────────────────────────
  function getWallDecoration(category, id) {
    const categoryData = WALL_DECORATIONS[category];
    if (!categoryData) return null;
    return categoryData.find(d => d.id === id);
  }

  // ── Get All Wall Decorations ─────────────────────────────────
  function getAllWallDecorations() {
    return WALL_DECORATIONS;
  }

  // ── Get Floor Details ────────────────────────────────────────
  function getFloorDetails() {
    return FLOOR_DETAILS;
  }

  // ── Get Corner Decorations ───────────────────────────────────
  function getCornerDecorations() {
    return CORNER_DECORATIONS;
  }

  // ── Public API ─────────────────────────────────────────────────
  window.environment = {
    initAreas,
    setSeason,
    getCurrentSeason,
    registerCustomerVisit,
    getArea,
    getAllAreas,
    getAreaDecorationState,
    updateAreaDecoration,
    
    // Phase 2: Environmental Storytelling
    getCornerDecoration,
    getWallDecoration,
    getAllWallDecorations,
    getFloorDetails,
    getCornerDecorations,
    
    AREAS,
    SEASONS,
    STORY_ELEMENTS,
    WALL_DECORATIONS,
    FLOOR_DETAILS,
    CORNER_DECORATIONS
  };

  // Auto-initialize
  if (typeof window !== 'undefined') {
    initAreas();
  }

})();