const MAX_BUYERS = 40;
const MAX_OFFERS = 40;
const MAX_UNITS = 5000;
const MAX_TIERS = 8;
const MAX_SHARE_LENGTH = 60_000;
const SCENARIO_FIELDS = ["title", "currency", "buyers", "offers", "planning"];
const PLANNING_FIELDS = ["maxTotalCost", "minimumUnits", "minimumBuyers", "maxOffers", "requiredBuyerIds"];
const BUYER_FIELDS = ["id", "label", "category", "quantity", "maxUnitPrice", "maxOrderTotal", "maxLandedCost", "latestDeliveryDays", "allowedVariants"];
const OFFER_FIELDS = ["id", "merchant", "category", "variant", "unitPrice", "minimumUnits", "deliveryDays", "capacity", "shippingPerBuyer", "tiers", "fulfillment"];
const TIER_FIELDS = ["minimumUnits", "unitPrice"];

export class ScenarioError extends Error {
  constructor(message) {
    super(message);
    this.name = "ScenarioError";
  }
}

export const presets = Object.freeze({
  neighbourhood: {
    title: "Neighbourhood coffee run",
    currency: "AUD",
    buyers: [
      buyer("B01", "North block", "Coffee beans", 2, 33, 7, ["Medium roast", "Dark roast"]),
      buyer("B02", "Garden row", "Coffee beans", 3, 31, 5, ["Medium roast"]),
      buyer("B03", "Library crew", "Coffee beans", 4, 35, 8, ["Medium roast", "Dark roast"]),
      buyer("B04", "Station flats", "Coffee beans", 2, 29, 4, ["Dark roast"]),
      buyer("B05", "West court", "Coffee beans", 3, 34, 6, ["Medium roast"])
    ],
    offers: [
      offer("O01", "Harbour Roasters", "Coffee beans", "Medium roast", 26, 8, 5, 20, 2),
      offer("O02", "Southbank Coffee", "Coffee beans", "Dark roast", 24, 6, 7, 16, 1.5),
      offer("O03", "Coastline Supply", "Coffee beans", "Medium roast", 23, 14, 8, 30, 3)
    ]
  },
  studio: {
    title: "Shared studio chairs",
    currency: "AUD",
    buyers: [
      buyer("B01", "Studio A", "Desk chair", 4, 280, 14, ["Black", "Grey"]),
      buyer("B02", "Studio B", "Desk chair", 6, 250, 12, ["Black"]),
      buyer("B03", "Workshop", "Desk chair", 3, 310, 20, ["Grey"]),
      buyer("B04", "Print room", "Desk chair", 5, 270, 16, ["Black", "Grey"])
    ],
    offers: [
      offer("O01", "Form Office", "Desk chair", "Black", 218, 10, 12, 20, 18),
      offer("O02", "Seat Works", "Desk chair", "Grey", 236, 7, 15, 14, 12),
      offer("O03", "Warehouse North", "Desk chair", "Black", 199, 20, 18, 30, 15)
    ]
  },
  tiers: {
    title: "Coffee price ladder",
    currency: "AUD",
    buyers: [
      buyer("B01", "Early group", "Coffee beans", 6, 30, 7, ["Medium roast"]),
      buyer("B02", "Price-sensitive group", "Coffee beans", 5, 24, 7, ["Medium roast"]),
      buyer("B03", "Small group", "Coffee beans", 4, 24, 7, ["Medium roast"]),
      buyer("B04", "Large group", "Coffee beans", 10, 20, 7, ["Medium roast"])
    ],
    offers: [
      { ...offer("O01", "Common Roast", "Coffee beans", "Medium roast", 28, 4, 5, 20, 3),
        tiers: [{ minimumUnits: 10, unitPrice: 24 }, { minimumUnits: 18, unitPrice: 20 }] },
      offer("O02", "Single Price Supply", "Coffee beans", "Medium roast", 25, 4, 5, 20, 0)
    ]
  },
  pantry: {
    title: "Community pantry staples",
    currency: "AUD",
    buyers: [
      buyer("B01", "Kitchen one", "Pantry box", 8, 52, 5, ["Standard", "Gluten free"]),
      buyer("B02", "Kitchen two", "Pantry box", 12, 48, 4, ["Standard"]),
      buyer("B03", "Care group", "Pantry box", 10, 55, 6, ["Gluten free"]),
      buyer("B04", "Community hall", "Pantry box", 14, 50, 5, ["Standard"])
    ],
    offers: [
      offer("O01", "Shared Shelf", "Pantry box", "Standard", 42, 25, 4, 50, 1),
      offer("O02", "Good Basket", "Pantry box", "Gluten free", 47, 15, 5, 30, 1),
      offer("O03", "Bulk Commons", "Pantry box", "Standard", 39, 50, 6, 80, 0)
    ]
  },
  officePantry: {
    title: "Office pantry bulk",
    currency: "AUD",
    buyers: [
      buyer("B01", "Floor three kitchen", "Office pantry crate", 6, 38, 5, ["Sweet snack", "Savoury snack"]),
      buyer("B02", "Design studio", "Office pantry crate", 8, 34, 4, ["Savoury snack"]),
      buyer("B03", "Support pod", "Office pantry crate", 5, 40, 6, ["Sweet snack"]),
      buyer("B04", "Night shift", "Office pantry crate", 7, 36, 5, ["Sweet snack", "Savoury snack"]),
      buyer("B05", "Front desk", "Office pantry crate", 4, 32, 3, ["Savoury snack"])
    ],
    offers: [
      offer("O01", "DeskBite Supply", "Office pantry crate", "Savoury snack", 28, 12, 4, 30, 2),
      offer("O02", "Sweet Locker", "Office pantry crate", "Sweet snack", 30, 8, 5, 24, 1.5),
      { ...offer("O03", "Campus Crate Co", "Office pantry crate", "Savoury snack", 32, 10, 6, 40, 0), fulfillment: "pickup" }
    ]
  },
  hardware: {
    title: "Hardware tools bulk",
    currency: "AUD",
    buyers: [
      buyer("B01", "Joinery bay", "Hand tool kit", 3, 190, 10, ["Metric", "Imperial"]),
      buyer("B02", "Site trailer", "Hand tool kit", 5, 175, 8, ["Metric"]),
      buyer("B03", "Repair bench", "Hand tool kit", 4, 210, 12, ["Imperial"]),
      buyer("B04", "Apprentice shop", "Hand tool kit", 6, 180, 9, ["Metric", "Imperial"]),
      buyer("B05", "Mobile crew", "Hand tool kit", 2, 165, 7, ["Metric"])
    ],
    offers: [
      offer("O01", "Forge & Co", "Hand tool kit", "Metric", 148, 10, 8, 20, 12),
      offer("O02", "Inch Works", "Hand tool kit", "Imperial", 156, 6, 10, 12, 10),
      { ...offer("O03", "Yard Pickup Tools", "Hand tool kit", "Metric", 142, 12, 6, 24, 18), fulfillment: "pickup", tiers: [{ minimumUnits: 16, unitPrice: 130 }] }
    ]
  },
  garden: {
    title: "Community garden bulk seed",
    currency: "AUD",
    buyers: [
      buyer("B01", "Plot twelve", "Garden seed pack", 4, 22, 10, ["Heirloom tomato", "Cover crop"]),
      buyer("B02", "Allotment row", "Garden seed pack", 8, 18, 8, ["Cover crop"]),
      buyer("B03", "School beds", "Garden seed pack", 6, 24, 12, ["Heirloom tomato", "Potting soil"]),
      buyer("B04", "Commons plot", "Garden seed pack", 10, 20, 9, ["Cover crop", "Potting soil"]),
      buyer("B05", "Raised beds", "Garden seed pack", 3, 16, 6, ["Potting soil"]),
      buyer("B06", "Volunteer crew", "Garden seed pack", 5, 21, 11, ["Heirloom tomato", "Cover crop", "Potting soil"])
    ],
    offers: [
      offer("O01", "Seed Share Co", "Garden seed pack", "Cover crop", 14, 12, 7, 30, 2),
      offer("O02", "Heirloom Packet", "Garden seed pack", "Heirloom tomato", 16, 8, 9, 20, 1.5),
      { ...offer("O03", "Soil Yard Pickup", "Garden seed pack", "Potting soil", 12, 10, 5, 24, 8), fulfillment: "pickup" }
    ]
  },
  schoolFete: {
    title: "School fete catering",
    currency: "AUD",
    buyers: [
      buyer("B01", "Year three stall", "Fete catering pack", 12, 18, 6, ["Sausage sizzle", "Cake stall"]),
      buyer("B02", "Cake stall crew", "Fete catering pack", 8, 16, 5, ["Cake stall"]),
      buyer("B03", "Drinks tent", "Fete catering pack", 10, 20, 7, ["Drinks cooler"]),
      buyer("B04", "P and C kitchen", "Fete catering pack", 16, 17, 6, ["Sausage sizzle", "Drinks cooler"]),
      buyer("B05", "Second-hand stall", "Fete catering pack", 6, 15, 4, ["Cake stall", "Drinks cooler"]),
      buyer("B06", "Sports tent", "Fete catering pack", 9, 19, 8, ["Sausage sizzle"])
    ],
    offers: [
      offer("O01", "Sizzle Supply Co", "Fete catering pack", "Sausage sizzle", 12, 18, 4, 40, 2),
      offer("O02", "Bake Share", "Fete catering pack", "Cake stall", 14, 10, 5, 24, 1.5),
      { ...offer("O03", "Hall Pickup Drinks", "Fete catering pack", "Drinks cooler", 11, 12, 3, 30, 6), fulfillment: "pickup" }
    ]
  },
  officeFruit: {
    title: "Office fruit box",
    currency: "AUD",
    buyers: [
      buyer("B01", "Floor kitchen", "Office fruit crate", 6, 22, 5, ["Citrus mix", "Mixed seasonal"]),
      buyer("B02", "Design studio", "Office fruit crate", 8, 18, 4, ["Apple crate"]),
      buyer("B03", "Support pod", "Office fruit crate", 5, 24, 6, ["Citrus mix"]),
      buyer("B04", "Night shift", "Office fruit crate", 7, 20, 5, ["Citrus mix", "Apple crate"]),
      buyer("B05", "Front desk", "Office fruit crate", 4, 16, 3, ["Mixed seasonal"]),
      buyer("B06", "Boardroom", "Office fruit crate", 9, 21, 7, ["Apple crate", "Mixed seasonal"])
    ],
    offers: [
      offer("O01", "Citrus Cart Co", "Office fruit crate", "Citrus mix", 14, 10, 4, 30, 2),
      offer("O02", "Apple Share", "Office fruit crate", "Apple crate", 15, 8, 5, 24, 1.5),
      { ...offer("O03", "Lobby Fruit Pickup", "Office fruit crate", "Mixed seasonal", 13, 12, 3, 28, 6), fulfillment: "pickup" }
    ]
  },
  libraryPaper: {
    title: "Library photocopy paper",
    currency: "AUD",
    buyers: [
      buyer("B01", "Main desk", "Photocopy paper ream", 10, 8, 7, ["A4 80gsm", "Recycled A4"]),
      buyer("B02", "Study carrels", "Photocopy paper ream", 16, 7, 5, ["A4 80gsm"]),
      buyer("B03", "Periodicals", "Photocopy paper ream", 6, 12, 10, ["A3 80gsm"]),
      buyer("B04", "Children wing", "Photocopy paper ream", 12, 9, 8, ["A4 80gsm", "A3 80gsm"]),
      buyer("B05", "Local history", "Photocopy paper ream", 8, 6, 4, ["Recycled A4"]),
      buyer("B06", "Branch annex", "Photocopy paper ream", 14, 8, 9, ["A4 80gsm", "Recycled A4"])
    ],
    offers: [
      offer("O01", "Desk Delivery Paper", "Photocopy paper ream", "A4 80gsm", 5.5, 20, 4, 50, 2),
      offer("O02", "Wide Format Supply", "Photocopy paper ream", "A3 80gsm", 9, 8, 6, 24, 3),
      { ...offer("O03", "Lobby Paper Pickup", "Photocopy paper ream", "Recycled A4", 5, 12, 2, 40, 4), fulfillment: "pickup" }
    ]
  },
  sportsKit: {
    title: "Sports club match-day kit",
    currency: "AUD",
    buyers: [
      buyer("B01", "Firsts squad", "Match-day kit pack", 8, 42, 6, ["Club jersey", "Training shorts"]),
      buyer("B02", "Reserves bench", "Match-day kit pack", 6, 36, 5, ["Club jersey"]),
      buyer("B03", "Juniors pack", "Match-day kit pack", 10, 28, 7, ["Training shorts"]),
      buyer("B04", "Touchline crew", "Match-day kit pack", 5, 24, 4, ["Water crate"]),
      buyer("B05", "Away strip", "Match-day kit pack", 7, 40, 8, ["Club jersey", "Water crate"]),
      buyer("B06", "Training group", "Match-day kit pack", 4, 22, 3, ["Training shorts", "Water crate"])
    ],
    offers: [
      offer("O01", "Field Kit Delivery", "Match-day kit pack", "Club jersey", 28, 12, 5, 40, 4),
      offer("O02", "Pitch Shorts Co", "Match-day kit pack", "Training shorts", 18, 10, 6, 24, 2),
      { ...offer("O03", "Clubhouse Kit Pickup", "Match-day kit pack", "Water crate", 14, 6, 2, 20, 8), fulfillment: "pickup" }
    ]
  },
  surfFirstAid: {
    title: "Surf club first-aid kit",
    currency: "AUD",
    buyers: [
      buyer("B01", "Patrol shed", "Surf first-aid kit", 6, 18, 7, ["Crepe bandage", "Ice pack"]),
      buyer("B02", "Nippers tent", "Surf first-aid kit", 10, 14, 5, ["Crepe bandage"]),
      buyer("B03", "First-aid room", "Surf first-aid kit", 8, 20, 8, ["Saline rinse"]),
      buyer("B04", "Beach tower", "Surf first-aid kit", 4, 12, 4, ["Ice pack"]),
      buyer("B05", "IRB crew", "Surf first-aid kit", 7, 16, 6, ["Crepe bandage", "Saline rinse"]),
      buyer("B06", "Clubhouse desk", "Surf first-aid kit", 5, 15, 3, ["Ice pack", "Saline rinse"])
    ],
    offers: [
      offer("O01", "Beach Kit Delivery", "Surf first-aid kit", "Crepe bandage", 11, 12, 4, 40, 3),
      offer("O02", "Ice Pack Run", "Surf first-aid kit", "Ice pack", 9, 8, 5, 24, 2),
      { ...offer("O03", "Clubhouse First-Aid Pickup", "Surf first-aid kit", "Saline rinse", 8, 6, 2, 20, 6), fulfillment: "pickup" }
    ]
  },
  theatreWardrobe: {
    title: "Theatre wardrobe kit",
    currency: "AUD",
    buyers: [
      buyer("B01", "Wardrobe truck", "Costume wardrobe pack", 8, 48, 8, ["Period costume", "Rehearsal blacks"]),
      buyer("B02", "Chorus dressing", "Costume wardrobe pack", 12, 36, 6, ["Rehearsal blacks"]),
      buyer("B03", "Principal cast", "Costume wardrobe pack", 5, 55, 10, ["Period costume", "Quick-change cloak"]),
      buyer("B04", "Green room rail", "Costume wardrobe pack", 4, 28, 4, ["Quick-change cloak"]),
      buyer("B05", "Understudy rail", "Costume wardrobe pack", 7, 44, 7, ["Period costume", "Rehearsal blacks"]),
      buyer("B06", "Tour crate", "Costume wardrobe pack", 6, 38, 5, ["Rehearsal blacks", "Quick-change cloak"])
    ],
    offers: [
      offer("O01", "Stage-door Costume Delivery", "Costume wardrobe pack", "Period costume", 32, 10, 5, 40, 5),
      offer("O02", "Blacks Run Co", "Costume wardrobe pack", "Rehearsal blacks", 22, 8, 6, 30, 3),
      { ...offer("O03", "Green-room Wardrobe Pickup", "Costume wardrobe pack", "Quick-change cloak", 18, 6, 2, 20, 8), fulfillment: "pickup" }
    ]
  },
  choirFolders: {
    title: "Community choir folders",
    currency: "AUD",
    buyers: [
      buyer("B01", "Soprano row", "Choir folder pack", 8, 28, 8, ["Soprano folder", "Alto folder"]),
      buyer("B02", "Alto desks", "Choir folder pack", 12, 22, 6, ["Alto folder"]),
      buyer("B03", "Tenor stand", "Choir folder pack", 6, 32, 10, ["Tenor folder", "Soprano folder"]),
      buyer("B04", "Bass crates", "Choir folder pack", 5, 20, 4, ["Bass folder"]),
      buyer("B05", "Library rail", "Choir folder pack", 9, 26, 7, ["Tenor folder", "Bass folder"]),
      buyer("B06", "Tour stack", "Choir folder pack", 7, 24, 5, ["Alto folder", "Bass folder"])
    ],
    offers: [
      offer("O01", "Rehearsal-room Folder Delivery", "Choir folder pack", "Soprano folder", 18, 10, 5, 40, 4),
      offer("O02", "Tenor Folder Cart", "Choir folder pack", "Tenor folder", 16, 8, 6, 24, 3),
      { ...offer("O03", "Hall Folder Pickup", "Choir folder pack", "Alto folder", 14, 8, 2, 30, 6), fulfillment: "pickup" }
    ]
  },
  scoutCamp: {
    title: "Scout camp kit",
    currency: "AUD",
    buyers: [
      buyer("B01", "Patrol crate", "Scout camp pack", 8, 28, 8, ["Synthetic compass", "Mess-tin"]),
      buyer("B02", "Troop store", "Scout camp pack", 12, 22, 6, ["Mess-tin"]),
      buyer("B03", "Camp kitchen", "Scout camp pack", 6, 32, 10, ["Mess-tin", "Groundsheet"]),
      buyer("B04", "Hike pack", "Scout camp pack", 5, 20, 4, ["Synthetic compass"]),
      buyer("B05", "Overnight rail", "Scout camp pack", 9, 26, 7, ["Groundsheet", "Synthetic compass"]),
      buyer("B06", "Hall cupboard", "Scout camp pack", 7, 24, 5, ["Mess-tin", "Groundsheet"])
    ],
    offers: [
      offer("O01", "Campsite Kit Delivery", "Scout camp pack", "Synthetic compass", 18, 10, 5, 40, 4),
      offer("O02", "Groundsheet Run", "Scout camp pack", "Groundsheet", 16, 8, 6, 24, 3),
      { ...offer("O03", "Scout-hall Kit Pickup", "Scout camp pack", "Mess-tin", 14, 8, 2, 30, 6), fulfillment: "pickup" }
    ]
  },
  schoolExcursionLunch: {
    title: "School excursion lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Year three crate", "Excursion lunch pack", 8, 18, 4, ["Mixed sandwich", "Fruit cup"]),
      buyer("B02", "Year five crate", "Excursion lunch pack", 12, 14, 3, ["Mixed sandwich"]),
      buyer("B03", "Bus cooler", "Excursion lunch pack", 6, 16, 5, ["Fruit cup", "Water crate"]),
      buyer("B04", "Staff hamper", "Excursion lunch pack", 5, 12, 2, ["Water crate"]),
      buyer("B05", "Spare hamper", "Excursion lunch pack", 9, 17, 4, ["Mixed sandwich", "Water crate"]),
      buyer("B06", "Hall trolley", "Excursion lunch pack", 7, 15, 3, ["Fruit cup", "Mixed sandwich"])
    ],
    offers: [
      offer("O01", "Coach-stop Lunch Delivery", "Excursion lunch pack", "Mixed sandwich", 11, 10, 3, 40, 3),
      offer("O02", "Fruit Cup Run", "Excursion lunch pack", "Fruit cup", 9, 8, 4, 24, 2),
      { ...offer("O03", "Hall Lunch Pickup", "Excursion lunch pack", "Water crate", 7, 8, 1, 30, 5), fulfillment: "pickup" }
    ]
  },
  netballCanteen: {
    title: "Netball canteen lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Firsts bench", "Canteen lunch pack", 8, 16, 4, ["Meat pie", "Garden salad"]),
      buyer("B02", "Juniors crate", "Canteen lunch pack", 12, 12, 3, ["Meat pie"]),
      buyer("B03", "Umpire hamper", "Canteen lunch pack", 6, 14, 5, ["Garden salad", "Still water"]),
      buyer("B04", "Gate cooler", "Canteen lunch pack", 5, 10, 2, ["Still water"]),
      buyer("B05", "Clubhouse trolley", "Canteen lunch pack", 9, 15, 4, ["Meat pie", "Still water"]),
      buyer("B06", "Score table", "Canteen lunch pack", 7, 13, 3, ["Garden salad", "Meat pie"])
    ],
    offers: [
      offer("O01", "Gate Canteen Delivery", "Canteen lunch pack", "Meat pie", 10, 10, 3, 40, 3),
      offer("O02", "Salad Cart Run", "Canteen lunch pack", "Garden salad", 8, 8, 4, 24, 2),
      { ...offer("O03", "Hall Canteen Pickup", "Canteen lunch pack", "Still water", 6, 8, 1, 30, 5), fulfillment: "pickup" }
    ]
  },
  swimmingCarnivalLunch: {
    title: "Swimming carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Lane crate", "Carnival lunch pack", 8, 16, 4, ["Carnival pie", "Lane salad"]),
      buyer("B02", "Dive bench", "Carnival lunch pack", 12, 12, 3, ["Carnival pie"]),
      buyer("B03", "Marshal hamper", "Carnival lunch pack", 6, 14, 5, ["Lane salad", "Pool water"]),
      buyer("B04", "Pool cooler", "Carnival lunch pack", 5, 10, 2, ["Pool water"]),
      buyer("B05", "Grandstand trolley", "Carnival lunch pack", 9, 15, 4, ["Carnival pie", "Pool water"]),
      buyer("B06", "Timekeeper table", "Carnival lunch pack", 7, 13, 3, ["Lane salad", "Carnival pie"])
    ],
    offers: [
      offer("O01", "Pool-deck Carnival Delivery", "Carnival lunch pack", "Carnival pie", 10, 10, 3, 40, 3),
      offer("O02", "Lane Salad Run", "Carnival lunch pack", "Lane salad", 8, 8, 4, 24, 2),
      { ...offer("O03", "Hall Carnival Pickup", "Carnival lunch pack", "Pool water", 6, 8, 1, 30, 5), fulfillment: "pickup" }
    ]
  },
  athleticsCarnivalLunch: {
    title: "Athletics carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Track crate", "Athletics lunch pack", 8, 16, 4, ["Athletics pie", "Track salad"]),
      buyer("B02", "Jump bench", "Athletics lunch pack", 12, 12, 3, ["Athletics pie"]),
      buyer("B03", "Marshal hamper", "Athletics lunch pack", 6, 14, 5, ["Track salad", "Track water"]),
      buyer("B04", "Track cooler", "Athletics lunch pack", 5, 10, 2, ["Track water"]),
      buyer("B05", "Grandstand trolley", "Athletics lunch pack", 9, 15, 4, ["Athletics pie", "Track water"]),
      buyer("B06", "Timekeeper table", "Athletics lunch pack", 7, 13, 3, ["Track salad", "Athletics pie"])
    ],
    offers: [
      offer("O01", "Track-side Athletics Delivery", "Athletics lunch pack", "Athletics pie", 10, 10, 3, 40, 3),
      offer("O02", "Track Salad Run", "Athletics lunch pack", "Track salad", 8, 8, 4, 24, 2),
      { ...offer("O03", "Hall Athletics Pickup", "Athletics lunch pack", "Track water", 6, 8, 1, 30, 5), fulfillment: "pickup" }
    ]
  },
  cricketCarnivalLunch: {
    title: "Cricket carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Pitch crate", "Cricket lunch pack", 9, 17, 4, ["Cricket pie", "Pitch salad"]),
      buyer("B02", "Crease bench", "Cricket lunch pack", 13, 13, 3, ["Cricket pie"]),
      buyer("B03", "Umpire hamper", "Cricket lunch pack", 7, 15, 5, ["Pitch salad", "Pitch water"]),
      buyer("B04", "Boundary cooler", "Cricket lunch pack", 6, 11, 2, ["Pitch water"]),
      buyer("B05", "Pavilion trolley", "Cricket lunch pack", 10, 16, 4, ["Cricket pie", "Pitch water"]),
      buyer("B06", "Scorer table", "Cricket lunch pack", 8, 14, 3, ["Pitch salad", "Cricket pie"])
    ],
    offers: [
      offer("O01", "Pitch-side Cricket Delivery", "Cricket lunch pack", "Cricket pie", 11, 11, 3, 42, 3),
      offer("O02", "Pitch Salad Run", "Cricket lunch pack", "Pitch salad", 9, 9, 4, 26, 2),
      { ...offer("O03", "Hall Cricket Pickup", "Cricket lunch pack", "Pitch water", 7, 8, 1, 32, 5), fulfillment: "pickup" }
    ]
  },
  tennisCarnivalLunch: {
    title: "Tennis carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Court crate", "Tennis lunch pack", 10, 18, 4, ["Tennis pie", "Court salad"]),
      buyer("B02", "Baseline bench", "Tennis lunch pack", 14, 14, 3, ["Tennis pie"]),
      buyer("B03", "Line-judge hamper", "Tennis lunch pack", 8, 16, 5, ["Court salad", "Court water"]),
      buyer("B04", "Baseline cooler", "Tennis lunch pack", 5, 12, 2, ["Court water"]),
      buyer("B05", "Clubhouse trolley", "Tennis lunch pack", 11, 17, 4, ["Tennis pie", "Court water"]),
      buyer("B06", "Umpire table", "Tennis lunch pack", 9, 15, 3, ["Court salad", "Tennis pie"])
    ],
    offers: [
      offer("O01", "Court-side Tennis Delivery", "Tennis lunch pack", "Tennis pie", 12, 12, 3, 44, 3),
      offer("O02", "Court Salad Run", "Tennis lunch pack", "Court salad", 10, 10, 4, 28, 2),
      { ...offer("O03", "Hall Tennis Pickup", "Tennis lunch pack", "Court water", 8, 8, 1, 34, 5), fulfillment: "pickup" }
    ]
  },
  basketballCarnivalLunch: {
    title: "Basketball carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Hoop crate", "Basketball lunch pack", 11, 19, 4, ["Basketball pie", "Bench salad"]),
      buyer("B02", "Key bench", "Basketball lunch pack", 15, 15, 3, ["Basketball pie"]),
      buyer("B03", "Referee hamper", "Basketball lunch pack", 9, 17, 5, ["Bench salad", "Bench water"]),
      buyer("B04", "Sideline cooler", "Basketball lunch pack", 6, 13, 2, ["Bench water"]),
      buyer("B05", "Scoreboard trolley", "Basketball lunch pack", 12, 18, 4, ["Basketball pie", "Bench water"]),
      buyer("B06", "Bench table", "Basketball lunch pack", 10, 16, 3, ["Bench salad", "Basketball pie"])
    ],
    offers: [
      offer("O01", "Court-side Basketball Delivery", "Basketball lunch pack", "Basketball pie", 13, 13, 3, 46, 3),
      offer("O02", "Bench Salad Run", "Basketball lunch pack", "Bench salad", 11, 11, 4, 30, 2),
      { ...offer("O03", "Hall Basketball Pickup", "Basketball lunch pack", "Bench water", 9, 9, 1, 36, 5), fulfillment: "pickup" }
    ]
  },
  volleyballCarnivalLunch: {
    title: "Volleyball carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Court crate", "Volleyball lunch pack", 12, 20, 4, ["Volleyball pie", "Sideline salad"]),
      buyer("B02", "Net bench", "Volleyball lunch pack", 16, 16, 3, ["Volleyball pie"]),
      buyer("B03", "Referee hamper", "Volleyball lunch pack", 10, 18, 5, ["Sideline salad", "Sideline water"]),
      buyer("B04", "Sideline cooler", "Volleyball lunch pack", 7, 14, 2, ["Sideline water"]),
      buyer("B05", "Scoreboard trolley", "Volleyball lunch pack", 13, 19, 4, ["Volleyball pie", "Sideline water"]),
      buyer("B06", "Bench table", "Volleyball lunch pack", 11, 17, 3, ["Sideline salad", "Volleyball pie"])
    ],
    offers: [
      offer("O01", "Court-side Volleyball Delivery", "Volleyball lunch pack", "Volleyball pie", 14, 14, 3, 48, 3),
      offer("O02", "Sideline Salad Run", "Volleyball lunch pack", "Sideline salad", 12, 12, 4, 34, 2),
      { ...offer("O03", "Hall Volleyball Pickup", "Volleyball lunch pack", "Sideline water", 10, 10, 1, 38, 5), fulfillment: "pickup" }
    ]
  },
  soccerCarnivalLunch: {
    title: "Soccer carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Pitch crate", "Soccer lunch pack", 13, 21, 4, ["Soccer pie", "Pitch salad"]),
      buyer("B02", "Goal bench", "Soccer lunch pack", 17, 17, 3, ["Soccer pie"]),
      buyer("B03", "Referee hamper", "Soccer lunch pack", 11, 19, 5, ["Pitch salad", "Pitch water"]),
      buyer("B04", "Sideline cooler", "Soccer lunch pack", 8, 15, 2, ["Pitch water"]),
      buyer("B05", "Scoreboard trolley", "Soccer lunch pack", 14, 20, 4, ["Soccer pie", "Pitch water"]),
      buyer("B06", "Bench table", "Soccer lunch pack", 12, 18, 3, ["Pitch salad", "Soccer pie"])
    ],
    offers: [
      offer("O01", "Court-side Soccer Delivery", "Soccer lunch pack", "Soccer pie", 15, 15, 3, 50, 3),
      offer("O02", "Pitch Salad Run", "Soccer lunch pack", "Pitch salad", 13, 13, 4, 38, 2),
      { ...offer("O03", "Hall Soccer Pickup", "Soccer lunch pack", "Pitch water", 11, 11, 1, 40, 5), fulfillment: "pickup" }
    ]
  },
  rugbyCarnivalLunch: {
    title: "Rugby carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Scrum crate", "Rugby lunch pack", 14, 22, 4, ["Rugby pie", "Tryline salad"]),
      buyer("B02", "Touch bench", "Rugby lunch pack", 18, 18, 3, ["Rugby pie"]),
      buyer("B03", "Referee hamper", "Rugby lunch pack", 12, 20, 5, ["Tryline salad", "Tryline water"]),
      buyer("B04", "Sideline cooler", "Rugby lunch pack", 9, 16, 2, ["Tryline water"]),
      buyer("B05", "Scoreboard trolley", "Rugby lunch pack", 15, 21, 4, ["Rugby pie", "Tryline water"]),
      buyer("B06", "Bench table", "Rugby lunch pack", 13, 19, 3, ["Tryline salad", "Rugby pie"])
    ],
    offers: [
      offer("O01", "Court-side Rugby Delivery", "Rugby lunch pack", "Rugby pie", 16, 16, 3, 52, 3),
      offer("O02", "Tryline Salad Run", "Rugby lunch pack", "Tryline salad", 14, 14, 4, 40, 2),
      { ...offer("O03", "Hall Rugby Pickup", "Rugby lunch pack", "Tryline water", 12, 12, 1, 42, 5), fulfillment: "pickup" }
    ]
  },
  hockeyCarnivalLunch: {
    title: "Hockey carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Boards crate", "Hockey lunch pack", 15, 23, 4, ["Hockey pie", "Boards salad"]),
      buyer("B02", "Goal bench", "Hockey lunch pack", 19, 19, 3, ["Hockey pie"]),
      buyer("B03", "Umpire hamper", "Hockey lunch pack", 13, 21, 5, ["Boards salad", "Boards water"]),
      buyer("B04", "Sideline cooler", "Hockey lunch pack", 10, 17, 2, ["Boards water"]),
      buyer("B05", "Scoreboard trolley", "Hockey lunch pack", 16, 22, 4, ["Hockey pie", "Boards water"]),
      buyer("B06", "Bench table", "Hockey lunch pack", 14, 20, 3, ["Boards salad", "Hockey pie"])
    ],
    offers: [
      offer("O01", "Court-side Hockey Delivery", "Hockey lunch pack", "Hockey pie", 17, 17, 3, 54, 3),
      offer("O02", "Boards Salad Run", "Hockey lunch pack", "Boards salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Hockey Pickup", "Hockey lunch pack", "Boards water", 13, 13, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  baseballCarnivalLunch: {
    title: "Baseball carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Dugout crate", "Baseball lunch pack", 15, 23, 4, ["Baseball pie", "Boards salad"]),
      buyer("B02", "Mound bench", "Baseball lunch pack", 19, 19, 3, ["Baseball pie"]),
      buyer("B03", "Umpire hamper", "Baseball lunch pack", 13, 21, 5, ["Boards salad", "Boards water"]),
      buyer("B04", "Sideline cooler", "Baseball lunch pack", 10, 17, 2, ["Boards water"]),
      buyer("B05", "Scoreboard trolley", "Baseball lunch pack", 16, 22, 4, ["Baseball pie", "Boards water"]),
      buyer("B06", "Bench table", "Baseball lunch pack", 14, 20, 3, ["Boards salad", "Baseball pie"])
    ],
    offers: [
      offer("O01", "Court-side Baseball Delivery", "Baseball lunch pack", "Baseball pie", 17, 17, 3, 54, 3),
      offer("O02", "Boards Salad Run", "Baseball lunch pack", "Boards salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Baseball Pickup", "Baseball lunch pack", "Boards water", 14, 14, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  softballCarnivalLunch: {
    title: "Softball carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Diamond crate", "Softball lunch pack", 15, 23, 4, ["Softball pie", "Boards salad"]),
      buyer("B02", "Circle bench", "Softball lunch pack", 19, 19, 3, ["Softball pie"]),
      buyer("B03", "Umpire hamper", "Softball lunch pack", 13, 21, 5, ["Boards salad", "Boards water"]),
      buyer("B04", "Sideline cooler", "Softball lunch pack", 10, 17, 2, ["Boards water"]),
      buyer("B05", "Scoreboard trolley", "Softball lunch pack", 16, 22, 4, ["Softball pie", "Boards water"]),
      buyer("B06", "Bench table", "Softball lunch pack", 14, 20, 3, ["Boards salad", "Softball pie"])
    ],
    offers: [
      offer("O01", "Court-side Softball Delivery", "Softball lunch pack", "Softball pie", 17, 17, 3, 54, 3),
      offer("O02", "Boards Salad Run", "Softball lunch pack", "Boards salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Softball Pickup", "Softball lunch pack", "Boards water", 15, 15, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  waterPoloCarnivalLunch: {
    title: "Water polo carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Pool crate", "Water polo lunch pack", 15, 23, 4, ["Water polo pie", "Pool salad"]),
      buyer("B02", "Goal bench", "Water polo lunch pack", 19, 19, 3, ["Water polo pie"]),
      buyer("B03", "Referee hamper", "Water polo lunch pack", 13, 21, 5, ["Pool salad", "Pool water"]),
      buyer("B04", "Sideline cooler", "Water polo lunch pack", 10, 17, 2, ["Pool water"]),
      buyer("B05", "Scoreboard trolley", "Water polo lunch pack", 16, 22, 4, ["Water polo pie", "Pool water"]),
      buyer("B06", "Bench table", "Water polo lunch pack", 14, 20, 3, ["Pool salad", "Water polo pie"])
    ],
    offers: [
      offer("O01", "Court-side Water Polo Delivery", "Water polo lunch pack", "Water polo pie", 17, 17, 3, 54, 3),
      offer("O02", "Pool Salad Run", "Water polo lunch pack", "Pool salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Water Polo Pickup", "Water polo lunch pack", "Pool water", 16, 16, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  rowingCarnivalLunch: {
    title: "Rowing carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Dock crate", "Rowing lunch pack", 15, 23, 4, ["Rowing pie", "Pontoon salad"]),
      buyer("B02", "Stroke bench", "Rowing lunch pack", 19, 19, 3, ["Rowing pie"]),
      buyer("B03", "Coxswain hamper", "Rowing lunch pack", 13, 21, 5, ["Pontoon salad", "Pontoon water"]),
      buyer("B04", "Sideline cooler", "Rowing lunch pack", 10, 17, 2, ["Pontoon water"]),
      buyer("B05", "Scoreboard trolley", "Rowing lunch pack", 16, 22, 4, ["Rowing pie", "Pontoon water"]),
      buyer("B06", "Bench table", "Rowing lunch pack", 14, 20, 3, ["Pontoon salad", "Rowing pie"])
    ],
    offers: [
      offer("O01", "Court-side Rowing Delivery", "Rowing lunch pack", "Rowing pie", 17, 17, 3, 54, 3),
      offer("O02", "Pontoon Salad Run", "Rowing lunch pack", "Pontoon salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Rowing Pickup", "Rowing lunch pack", "Pontoon water", 17, 17, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  sailingCarnivalLunch: {
    title: "Sailing carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Jetty crate", "Sailing lunch pack", 15, 23, 4, ["Sailing pie", "Marina salad"]),
      buyer("B02", "Helm bench", "Sailing lunch pack", 19, 19, 3, ["Sailing pie"]),
      buyer("B03", "Skipper hamper", "Sailing lunch pack", 13, 21, 5, ["Marina salad", "Marina water"]),
      buyer("B04", "Sideline cooler", "Sailing lunch pack", 10, 17, 2, ["Marina water"]),
      buyer("B05", "Scoreboard trolley", "Sailing lunch pack", 16, 22, 4, ["Sailing pie", "Marina water"]),
      buyer("B06", "Bench table", "Sailing lunch pack", 14, 20, 3, ["Marina salad", "Sailing pie"])
    ],
    offers: [
      offer("O01", "Court-side Sailing Delivery", "Sailing lunch pack", "Sailing pie", 17, 17, 3, 54, 3),
      offer("O02", "Marina Salad Run", "Sailing lunch pack", "Marina salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Sailing Pickup", "Sailing lunch pack", "Marina water", 17, 18, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  canoeingCarnivalLunch: {
    title: "Canoeing carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Canoe-shed crate", "Canoeing lunch pack", 15, 23, 4, ["Canoeing pie", "Clubhouse salad"]),
      buyer("B02", "Paddle bench", "Canoeing lunch pack", 19, 19, 3, ["Canoeing pie"]),
      buyer("B03", "Bow hamper", "Canoeing lunch pack", 13, 21, 5, ["Clubhouse salad", "Clubhouse water"]),
      buyer("B04", "Sideline cooler", "Canoeing lunch pack", 10, 17, 2, ["Clubhouse water"]),
      buyer("B05", "Scoreboard trolley", "Canoeing lunch pack", 16, 22, 4, ["Canoeing pie", "Clubhouse water"]),
      buyer("B06", "Bench table", "Canoeing lunch pack", 14, 20, 3, ["Clubhouse salad", "Canoeing pie"])
    ],
    offers: [
      offer("O01", "Court-side Canoeing Delivery", "Canoeing lunch pack", "Canoeing pie", 17, 17, 3, 54, 3),
      offer("O02", "Clubhouse Salad Run", "Canoeing lunch pack", "Clubhouse salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Canoeing Pickup", "Canoeing lunch pack", "Clubhouse water", 17, 19, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  kayakingCarnivalLunch: {
    title: "Kayaking carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Kayak-rack crate", "Kayaking lunch pack", 15, 23, 4, ["Kayaking pie", "Boathouse salad"]),
      buyer("B02", "Spraydeck bench", "Kayaking lunch pack", 19, 19, 3, ["Kayaking pie"]),
      buyer("B03", "Bow hamper", "Kayaking lunch pack", 13, 21, 5, ["Boathouse salad", "Boathouse water"]),
      buyer("B04", "Sideline cooler", "Kayaking lunch pack", 10, 17, 2, ["Boathouse water"]),
      buyer("B05", "Scoreboard trolley", "Kayaking lunch pack", 16, 22, 4, ["Kayaking pie", "Boathouse water"]),
      buyer("B06", "Bench table", "Kayaking lunch pack", 14, 20, 3, ["Boathouse salad", "Kayaking pie"])
    ],
    offers: [
      offer("O01", "Court-side Kayaking Delivery", "Kayaking lunch pack", "Kayaking pie", 17, 17, 3, 54, 3),
      offer("O02", "Boathouse Salad Run", "Kayaking lunch pack", "Boathouse salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Kayaking Pickup", "Kayaking lunch pack", "Boathouse water", 17, 20, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  dragonBoatCarnivalLunch: {
    title: "Dragon boat carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Dragon-boat crate", "Dragon boat lunch pack", 15, 23, 4, ["Dragon boat pie", "Drum salad"]),
      buyer("B02", "Drummer bench", "Dragon boat lunch pack", 19, 19, 3, ["Dragon boat pie"]),
      buyer("B03", "Stroke hamper", "Dragon boat lunch pack", 13, 21, 5, ["Drum salad", "Drum water"]),
      buyer("B04", "Sideline cooler", "Dragon boat lunch pack", 10, 17, 2, ["Drum water"]),
      buyer("B05", "Scoreboard trolley", "Dragon boat lunch pack", 16, 22, 4, ["Dragon boat pie", "Drum water"]),
      buyer("B06", "Bench table", "Dragon boat lunch pack", 14, 20, 3, ["Drum salad", "Dragon boat pie"])
    ],
    offers: [
      offer("O01", "Court-side Dragon Boat Delivery", "Dragon boat lunch pack", "Dragon boat pie", 17, 17, 3, 54, 3),
      offer("O02", "Drum Salad Run", "Dragon boat lunch pack", "Drum salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Dragon Boat Pickup", "Dragon boat lunch pack", "Drum water", 17, 21, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  surfCarnivalLunch: {
    title: "Surf carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Surf-rack crate", "Surf lunch pack", 15, 23, 4, ["Surf pie", "Beach salad"]),
      buyer("B02", "Board-bag bench", "Surf lunch pack", 19, 19, 3, ["Surf pie"]),
      buyer("B03", "Break hamper", "Surf lunch pack", 13, 21, 5, ["Beach salad", "Beach water"]),
      buyer("B04", "Sideline cooler", "Surf lunch pack", 10, 17, 2, ["Beach water"]),
      buyer("B05", "Scoreboard trolley", "Surf lunch pack", 16, 22, 4, ["Surf pie", "Beach water"]),
      buyer("B06", "Bench table", "Surf lunch pack", 14, 20, 3, ["Beach salad", "Surf pie"])
    ],
    offers: [
      offer("O01", "Court-side Surf Delivery", "Surf lunch pack", "Surf pie", 17, 17, 3, 54, 3),
      offer("O02", "Beach Salad Run", "Surf lunch pack", "Beach salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Surf Pickup", "Surf lunch pack", "Beach water", 17, 22, 1, 44, 5), fulfillment: "pickup" }
    ]
  },
  triathlonCarnivalLunch: {
    title: "Triathlon carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Tri-rack crate", "Triathlon lunch pack", 15, 23, 4, ["Tri pie", "Beach salad"]),
      buyer("B02", "Board-bag bench", "Triathlon lunch pack", 19, 19, 3, ["Tri pie"]),
      buyer("B03", "Break hamper", "Triathlon lunch pack", 14, 21, 5, ["Beach salad", "Beach water"]),
      buyer("B04", "Sideline cooler", "Triathlon lunch pack", 10, 18, 2, ["Beach water"]),
      buyer("B05", "Scoreboard trolley", "Triathlon lunch pack", 16, 22, 4, ["Tri pie", "Beach water"]),
      buyer("B06", "Bench table", "Triathlon lunch pack", 14, 20, 3, ["Beach salad", "Tri pie"])
    ],
    offers: [
      offer("O01", "Court-side Triathlon Delivery", "Triathlon lunch pack", "Tri pie", 17, 17, 3, 54, 3),
      offer("O02", "Beach Salad Run", "Triathlon lunch pack", "Beach salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Triathlon Pickup", "Triathlon lunch pack", "Beach water", 18, 23, 1, 46, 5), fulfillment: "pickup" }
    ]
  },
  cyclingCarnivalLunch: {
    title: "Cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Cycle-rack crate", "Cycling lunch pack", 15, 23, 4, ["Cycle pie", "Velodrome salad"]),
      buyer("B02", "Board-bag bench", "Cycling lunch pack", 19, 19, 3, ["Cycle pie"]),
      buyer("B03", "Break hamper", "Cycling lunch pack", 15, 21, 5, ["Velodrome salad", "Velodrome water"]),
      buyer("B04", "Sideline cooler", "Cycling lunch pack", 10, 19, 2, ["Velodrome water"]),
      buyer("B05", "Scoreboard trolley", "Cycling lunch pack", 16, 22, 4, ["Cycle pie", "Velodrome water"]),
      buyer("B06", "Bench table", "Cycling lunch pack", 14, 20, 3, ["Velodrome salad", "Cycle pie"])
    ],
    offers: [
      offer("O01", "Court-side Cycling Delivery", "Cycling lunch pack", "Cycle pie", 17, 17, 3, 54, 3),
      offer("O02", "Velodrome Salad Run", "Cycling lunch pack", "Velodrome salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Cycling Pickup", "Cycling lunch pack", "Velodrome water", 19, 24, 1, 48, 5), fulfillment: "pickup" }
    ]
  },
  mountainBikeCarnivalLunch: {
    title: "Mountain bike carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Trail-rack crate", "Mountain bike lunch pack", 15, 23, 4, ["Trail pie", "Trail salad"]),
      buyer("B02", "Board-bag bench", "Mountain bike lunch pack", 19, 19, 3, ["Trail pie"]),
      buyer("B03", "Break hamper", "Mountain bike lunch pack", 15, 21, 5, ["Trail salad", "Trail water"]),
      buyer("B04", "Sideline cooler", "Mountain bike lunch pack", 11, 20, 2, ["Trail water"]),
      buyer("B05", "Scoreboard trolley", "Mountain bike lunch pack", 16, 22, 4, ["Trail pie", "Trail water"]),
      buyer("B06", "Bench table", "Mountain bike lunch pack", 14, 20, 3, ["Trail salad", "Trail pie"])
    ],
    offers: [
      offer("O01", "Court-side Mountain Bike Delivery", "Mountain bike lunch pack", "Trail pie", 17, 17, 3, 54, 3),
      offer("O02", "Trail Salad Run", "Mountain bike lunch pack", "Trail salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Mountain Bike Pickup", "Mountain bike lunch pack", "Trail water", 20, 25, 1, 50, 5), fulfillment: "pickup" }
    ]
  },
  bmxCarnivalLunch: {
    title: "BMX carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Pump-rack crate", "BMX lunch pack", 15, 23, 4, ["BMX pie", "Pump salad"]),
      buyer("B02", "Board-bag bench", "BMX lunch pack", 19, 19, 3, ["BMX pie"]),
      buyer("B03", "Break hamper", "BMX lunch pack", 15, 21, 5, ["Pump salad", "Pump water"]),
      buyer("B04", "Sideline cooler", "BMX lunch pack", 12, 21, 2, ["Pump water"]),
      buyer("B05", "Scoreboard trolley", "BMX lunch pack", 16, 22, 4, ["BMX pie", "Pump water"]),
      buyer("B06", "Bench table", "BMX lunch pack", 14, 20, 3, ["Pump salad", "BMX pie"])
    ],
    offers: [
      offer("O01", "Court-side BMX Delivery", "BMX lunch pack", "BMX pie", 17, 17, 3, 54, 3),
      offer("O02", "Pump Salad Run", "BMX lunch pack", "Pump salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall BMX Pickup", "BMX lunch pack", "Pump water", 21, 26, 1, 52, 5), fulfillment: "pickup" }
    ]
  },
  cycloCrossCarnivalLunch: {
    title: "Cyclo-cross carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Pit-rack crate", "Cyclo-cross lunch pack", 15, 23, 4, ["Cyclo-cross pie", "Barrier salad"]),
      buyer("B02", "Board-bag bench", "Cyclo-cross lunch pack", 19, 19, 3, ["Cyclo-cross pie"]),
      buyer("B03", "Break hamper", "Cyclo-cross lunch pack", 15, 22, 5, ["Barrier salad", "Pit water"]),
      buyer("B04", "Sideline cooler", "Cyclo-cross lunch pack", 13, 22, 2, ["Pit water"]),
      buyer("B05", "Scoreboard trolley", "Cyclo-cross lunch pack", 16, 22, 4, ["Cyclo-cross pie", "Pit water"]),
      buyer("B06", "Bench table", "Cyclo-cross lunch pack", 14, 20, 3, ["Barrier salad", "Cyclo-cross pie"])
    ],
    offers: [
      offer("O01", "Court-side Cyclo-cross Delivery", "Cyclo-cross lunch pack", "Cyclo-cross pie", 17, 17, 3, 54, 3),
      offer("O02", "Barrier Salad Run", "Cyclo-cross lunch pack", "Barrier salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Cyclo-cross Pickup", "Cyclo-cross lunch pack", "Pit water", 22, 27, 1, 54, 5), fulfillment: "pickup" }
    ]
  },
  trackCyclingCarnivalLunch: {
    title: "Track cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Sprint-rack crate", "Track cycling lunch pack", 15, 23, 4, ["Keirin pie", "Sprint salad"]),
      buyer("B02", "Board-bag bench", "Track cycling lunch pack", 19, 19, 3, ["Keirin pie"]),
      buyer("B03", "Break hamper", "Track cycling lunch pack", 15, 23, 5, ["Sprint salad", "Keirin water"]),
      buyer("B04", "Sideline cooler", "Track cycling lunch pack", 14, 23, 2, ["Keirin water"]),
      buyer("B05", "Scoreboard trolley", "Track cycling lunch pack", 16, 22, 4, ["Keirin pie", "Keirin water"]),
      buyer("B06", "Bench table", "Track cycling lunch pack", 13, 20, 3, ["Sprint salad", "Keirin pie"])
    ],
    offers: [
      offer("O01", "Court-side Track Cycling Delivery", "Track cycling lunch pack", "Keirin pie", 17, 17, 3, 54, 3),
      offer("O02", "Sprint Salad Run", "Track cycling lunch pack", "Sprint salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Track Cycling Pickup", "Track cycling lunch pack", "Keirin water", 23, 28, 1, 56, 5), fulfillment: "pickup" }
    ]
  },
  gravelCyclingCarnivalLunch: {
    title: "Gravel cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Gravel-rack crate", "Gravel cycling lunch pack", 15, 23, 4, ["Gravel pie", "Feed-zone salad"]),
      buyer("B02", "Drop-bar bench", "Gravel cycling lunch pack", 19, 19, 3, ["Gravel pie"]),
      buyer("B03", "Feed-zone hamper", "Gravel cycling lunch pack", 15, 24, 5, ["Feed-zone salad", "Neutral water"]),
      buyer("B04", "Sideline cooler", "Gravel cycling lunch pack", 15, 24, 2, ["Neutral water"]),
      buyer("B05", "Scoreboard trolley", "Gravel cycling lunch pack", 16, 22, 4, ["Gravel pie", "Neutral water"]),
      buyer("B06", "Bench table", "Gravel cycling lunch pack", 13, 20, 3, ["Feed-zone salad", "Gravel pie"])
    ],
    offers: [
      offer("O01", "Court-side Gravel Cycling Delivery", "Gravel cycling lunch pack", "Gravel pie", 17, 17, 3, 54, 3),
      offer("O02", "Feed-zone Salad Run", "Gravel cycling lunch pack", "Feed-zone salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Gravel Cycling Pickup", "Gravel cycling lunch pack", "Neutral water", 24, 29, 1, 58, 5), fulfillment: "pickup" }
    ]
  },
  roadCyclingCarnivalLunch: {
    title: "Road cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Hood-rack crate", "Road cycling lunch pack", 15, 23, 4, ["Road pie", "Peloton salad"]),
      buyer("B02", "Brake-hood bench", "Road cycling lunch pack", 19, 19, 3, ["Road pie"]),
      buyer("B03", "Feed-station hamper", "Road cycling lunch pack", 15, 25, 5, ["Peloton salad", "Bottle water"]),
      buyer("B04", "Sideline cooler", "Road cycling lunch pack", 16, 25, 2, ["Bottle water"]),
      buyer("B05", "Scoreboard trolley", "Road cycling lunch pack", 16, 22, 4, ["Road pie", "Bottle water"]),
      buyer("B06", "Bench table", "Road cycling lunch pack", 13, 20, 3, ["Peloton salad", "Road pie"])
    ],
    offers: [
      offer("O01", "Court-side Road Cycling Delivery", "Road cycling lunch pack", "Road pie", 17, 17, 3, 54, 3),
      offer("O02", "Peloton Salad Run", "Road cycling lunch pack", "Peloton salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Road Cycling Pickup", "Road cycling lunch pack", "Bottle water", 25, 30, 1, 60, 5), fulfillment: "pickup" }
    ]
  },
  criteriumCyclingCarnivalLunch: {
    title: "Criterium cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Circuit-rack crate", "Criterium lunch pack", 15, 23, 4, ["Criterium pie", "Circuit salad"]),
      buyer("B02", "Apex-bar bench", "Criterium lunch pack", 19, 19, 3, ["Criterium pie"]),
      buyer("B03", "Pit-lane hamper", "Criterium lunch pack", 15, 26, 5, ["Circuit salad", "Circuit water"]),
      buyer("B04", "Sideline cooler", "Criterium lunch pack", 17, 26, 2, ["Circuit water"]),
      buyer("B05", "Scoreboard trolley", "Criterium lunch pack", 16, 22, 4, ["Criterium pie", "Circuit water"]),
      buyer("B06", "Bench table", "Criterium lunch pack", 13, 20, 3, ["Circuit salad", "Criterium pie"])
    ],
    offers: [
      offer("O01", "Court-side Criterium Delivery", "Criterium lunch pack", "Criterium pie", 17, 17, 3, 54, 3),
      offer("O02", "Circuit Salad Run", "Criterium lunch pack", "Circuit salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Criterium Pickup", "Criterium lunch pack", "Circuit water", 26, 31, 1, 62, 5), fulfillment: "pickup" }
    ]
  },
  timeTrialCyclingCarnivalLunch: {
    title: "Time-trial cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Start-ramp crate", "Time-trial lunch pack", 15, 23, 4, ["Time-trial pie", "Ramp salad"]),
      buyer("B02", "Timing-hut bench", "Time-trial lunch pack", 19, 19, 3, ["Time-trial pie"]),
      buyer("B03", "Time-check hamper", "Time-trial lunch pack", 15, 27, 5, ["Ramp salad", "Ramp water"]),
      buyer("B04", "Sideline cooler", "Time-trial lunch pack", 18, 27, 2, ["Ramp water"]),
      buyer("B05", "Scoreboard trolley", "Time-trial lunch pack", 16, 22, 4, ["Time-trial pie", "Ramp water"]),
      buyer("B06", "Bench table", "Time-trial lunch pack", 13, 20, 3, ["Ramp salad", "Time-trial pie"])
    ],
    offers: [
      offer("O01", "Court-side Time Trial Delivery", "Time-trial lunch pack", "Time-trial pie", 17, 17, 3, 54, 3),
      offer("O02", "Ramp Salad Run", "Time-trial lunch pack", "Ramp salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Time Trial Pickup", "Time-trial lunch pack", "Ramp water", 27, 32, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  hillClimbCyclingCarnivalLunch: {
    title: "Hill-climb cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Hairpin crate", "Hill-climb lunch pack", 15, 23, 4, ["Hill-climb pie", "Hairpin salad"]),
      buyer("B02", "Summit-marshal bench", "Hill-climb lunch pack", 19, 19, 3, ["Hill-climb pie"]),
      buyer("B03", "Hairpin hamper", "Hill-climb lunch pack", 15, 28, 5, ["Hairpin salad", "Hairpin water"]),
      buyer("B04", "Sideline cooler", "Hill-climb lunch pack", 19, 28, 2, ["Hairpin water"]),
      buyer("B05", "Scoreboard trolley", "Hill-climb lunch pack", 16, 22, 4, ["Hill-climb pie", "Hairpin water"]),
      buyer("B06", "Bench table", "Hill-climb lunch pack", 13, 20, 3, ["Hairpin salad", "Hill-climb pie"])
    ],
    offers: [
      offer("O01", "Court-side Hill Climb Delivery", "Hill-climb lunch pack", "Hill-climb pie", 17, 17, 3, 54, 3),
      offer("O02", "Hairpin Salad Run", "Hill-climb lunch pack", "Hairpin salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Hill Climb Pickup", "Hill-climb lunch pack", "Hairpin water", 28, 33, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  keirinCyclingCarnivalLunch: {
    title: "Keirin cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Derny crate", "Keirin lunch pack", 15, 23, 4, ["Keirin pie", "Derny salad"]),
      buyer("B02", "Keirin-gate bench", "Keirin lunch pack", 19, 19, 3, ["Keirin pie"]),
      buyer("B03", "Pacer hamper", "Keirin lunch pack", 15, 30, 5, ["Derny salad", "Derny water"]),
      buyer("B04", "Sideline cooler", "Keirin lunch pack", 20, 30, 2, ["Derny water"]),
      buyer("B05", "Scoreboard trolley", "Keirin lunch pack", 16, 22, 4, ["Keirin pie", "Derny water"]),
      buyer("B06", "Bench table", "Keirin lunch pack", 13, 20, 3, ["Derny salad", "Keirin pie"])
    ],
    offers: [
      offer("O01", "Court-side Keirin Delivery", "Keirin lunch pack", "Keirin pie", 17, 17, 3, 54, 3),
      offer("O02", "Derny Salad Run", "Keirin lunch pack", "Derny salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Keirin Pickup", "Keirin lunch pack", "Derny water", 30, 34, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  madisonCyclingCarnivalLunch: {
    title: "Madison cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Madison-pair crate", "Madison lunch pack", 15, 23, 4, ["Madison pie", "Handsling salad"]),
      buyer("B02", "Handsling bench", "Madison lunch pack", 19, 19, 3, ["Madison pie"]),
      buyer("B03", "Pairing hamper", "Madison lunch pack", 15, 31, 5, ["Handsling salad", "Handsling water"]),
      buyer("B04", "Sideline cooler", "Madison lunch pack", 21, 31, 2, ["Handsling water"]),
      buyer("B05", "Scoreboard trolley", "Madison lunch pack", 16, 22, 4, ["Madison pie", "Handsling water"]),
      buyer("B06", "Bench table", "Madison lunch pack", 13, 20, 3, ["Handsling salad", "Madison pie"])
    ],
    offers: [
      offer("O01", "Court-side Madison Delivery", "Madison lunch pack", "Madison pie", 17, 17, 3, 54, 3),
      offer("O02", "Handsling Salad Run", "Madison lunch pack", "Handsling salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Madison Pickup", "Madison lunch pack", "Handsling water", 31, 35, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  omniumCyclingCarnivalLunch: {
    title: "Omnium cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Omnium-board crate", "Omnium lunch pack", 15, 23, 4, ["Omnium pie", "Tempo salad"]),
      buyer("B02", "Flying-200 bench", "Omnium lunch pack", 19, 19, 3, ["Omnium pie"]),
      buyer("B03", "Elimination hamper", "Omnium lunch pack", 15, 32, 5, ["Tempo salad", "Tempo water"]),
      buyer("B04", "Sideline cooler", "Omnium lunch pack", 22, 32, 2, ["Tempo water"]),
      buyer("B05", "Scoreboard trolley", "Omnium lunch pack", 16, 22, 4, ["Omnium pie", "Tempo water"]),
      buyer("B06", "Bench table", "Omnium lunch pack", 13, 20, 3, ["Tempo salad", "Omnium pie"])
    ],
    offers: [
      offer("O01", "Court-side Omnium Delivery", "Omnium lunch pack", "Omnium pie", 17, 17, 3, 54, 3),
      offer("O02", "Tempo Salad Run", "Omnium lunch pack", "Tempo salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Omnium Pickup", "Omnium lunch pack", "Tempo water", 32, 36, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  pointsRaceCyclingCarnivalLunch: {
    title: "Points-race cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Points-sprint crate", "Points-race lunch pack", 15, 23, 4, ["Points-race pie", "Bell salad"]),
      buyer("B02", "Bell-lap bench", "Points-race lunch pack", 19, 19, 3, ["Points-race pie"]),
      buyer("B03", "Prime-board hamper", "Points-race lunch pack", 15, 33, 5, ["Bell salad", "Prime water"]),
      buyer("B04", "Sideline cooler", "Points-race lunch pack", 23, 33, 2, ["Prime water"]),
      buyer("B05", "Scoreboard trolley", "Points-race lunch pack", 16, 22, 4, ["Points-race pie", "Prime water"]),
      buyer("B06", "Bench table", "Points-race lunch pack", 13, 20, 3, ["Bell salad", "Points-race pie"])
    ],
    offers: [
      offer("O01", "Court-side Points-race Delivery", "Points-race lunch pack", "Points-race pie", 17, 17, 3, 54, 3),
      offer("O02", "Bell Salad Run", "Points-race lunch pack", "Bell salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Points-race Pickup", "Points-race lunch pack", "Prime water", 33, 37, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  scratchCyclingCarnivalLunch: {
    title: "Scratch cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Scratch-bunch crate", "Scratch lunch pack", 15, 23, 4, ["Scratch pie", "Bunch salad"]),
      buyer("B02", "Bunch-finish bench", "Scratch lunch pack", 19, 19, 3, ["Scratch pie"]),
      buyer("B03", "Scratch-chip hamper", "Scratch lunch pack", 15, 34, 5, ["Bunch salad", "Chip water"]),
      buyer("B04", "Sideline cooler", "Scratch lunch pack", 24, 34, 2, ["Chip water"]),
      buyer("B05", "Scoreboard trolley", "Scratch lunch pack", 16, 22, 4, ["Scratch pie", "Chip water"]),
      buyer("B06", "Bench table", "Scratch lunch pack", 13, 20, 3, ["Bunch salad", "Scratch pie"])
    ],
    offers: [
      offer("O01", "Court-side Scratch Delivery", "Scratch lunch pack", "Scratch pie", 17, 17, 3, 54, 3),
      offer("O02", "Bunch Salad Run", "Scratch lunch pack", "Bunch salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Scratch Pickup", "Scratch lunch pack", "Chip water", 34, 38, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  individualPursuitCyclingCarnivalLunch: {
    title: "Individual-pursuit cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Pursuit-line crate", "Individual-pursuit lunch pack", 15, 23, 4, ["Individual-pursuit pie", "Catch salad"]),
      buyer("B02", "Catch-bell bench", "Individual-pursuit lunch pack", 19, 19, 3, ["Individual-pursuit pie"]),
      buyer("B03", "Pursuit-chip hamper", "Individual-pursuit lunch pack", 15, 36, 5, ["Catch salad", "Pursuit water"]),
      buyer("B04", "Sideline cooler", "Individual-pursuit lunch pack", 26, 36, 2, ["Pursuit water"]),
      buyer("B05", "Scoreboard trolley", "Individual-pursuit lunch pack", 16, 22, 4, ["Individual-pursuit pie", "Pursuit water"]),
      buyer("B06", "Bench table", "Individual-pursuit lunch pack", 13, 20, 3, ["Catch salad", "Individual-pursuit pie"])
    ],
    offers: [
      offer("O01", "Court-side Individual-pursuit Delivery", "Individual-pursuit lunch pack", "Individual-pursuit pie", 17, 17, 3, 54, 3),
      offer("O02", "Catch Salad Run", "Individual-pursuit lunch pack", "Catch salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Individual-pursuit Pickup", "Individual-pursuit lunch pack", "Pursuit water", 36, 40, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  teamPursuitCyclingCarnivalLunch: {
    title: "Team-pursuit cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Changeover-bell crate", "Team-pursuit lunch pack", 15, 23, 4, ["Team-pursuit pie", "Changeover salad"]),
      buyer("B02", "Quartet-board bench", "Team-pursuit lunch pack", 19, 19, 3, ["Team-pursuit pie"]),
      buyer("B03", "Team-pursuit-rota hamper", "Team-pursuit lunch pack", 15, 38, 5, ["Changeover salad", "Quartet water"]),
      buyer("B04", "Sideline cooler", "Team-pursuit lunch pack", 28, 38, 2, ["Quartet water"]),
      buyer("B05", "Scoreboard trolley", "Team-pursuit lunch pack", 16, 22, 4, ["Team-pursuit pie", "Quartet water"]),
      buyer("B06", "Bench table", "Team-pursuit lunch pack", 13, 20, 3, ["Changeover salad", "Team-pursuit pie"])
    ],
    offers: [
      offer("O01", "Court-side Team-pursuit Delivery", "Team-pursuit lunch pack", "Team-pursuit pie", 17, 17, 3, 54, 3),
      offer("O02", "Changeover Salad Run", "Team-pursuit lunch pack", "Changeover salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Team-pursuit Pickup", "Team-pursuit lunch pack", "Quartet water", 38, 42, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  teamSprintCyclingCarnivalLunch: {
    title: "Team-sprint cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Start-gate crate", "Team-sprint lunch pack", 15, 23, 4, ["Team-sprint pie", "Relay salad"]),
      buyer("B02", "Flying-relay bench", "Team-sprint lunch pack", 19, 19, 3, ["Team-sprint pie"]),
      buyer("B03", "Trio-board hamper", "Team-sprint lunch pack", 15, 40, 5, ["Relay salad", "Trio water"]),
      buyer("B04", "Sideline cooler", "Team-sprint lunch pack", 30, 40, 2, ["Trio water"]),
      buyer("B05", "Scoreboard trolley", "Team-sprint lunch pack", 16, 22, 4, ["Team-sprint pie", "Trio water"]),
      buyer("B06", "Bench table", "Team-sprint lunch pack", 13, 20, 3, ["Relay salad", "Team-sprint pie"])
    ],
    offers: [
      offer("O01", "Court-side Team-sprint Delivery", "Team-sprint lunch pack", "Team-sprint pie", 17, 17, 3, 54, 3),
      offer("O02", "Relay Salad Run", "Team-sprint lunch pack", "Relay salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Team-sprint Pickup", "Team-sprint lunch pack", "Trio water", 40, 43, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  firstAidCyclingCarnivalLunch: {
    title: "First-aid cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Treatment-tent crate", "First-aid lunch pack", 15, 23, 4, ["First-aid pie", "Tent salad"]),
      buyer("B02", "Ice-pack-rota bench", "First-aid lunch pack", 19, 19, 3, ["First-aid pie"]),
      buyer("B03", "Triage-board hamper", "First-aid lunch pack", 15, 42, 5, ["Tent salad", "Triage water"]),
      buyer("B04", "Sideline cooler", "First-aid lunch pack", 32, 42, 2, ["Triage water"]),
      buyer("B05", "Scoreboard trolley", "First-aid lunch pack", 16, 22, 4, ["First-aid pie", "Triage water"]),
      buyer("B06", "Bench table", "First-aid lunch pack", 13, 20, 3, ["Tent salad", "First-aid pie"])
    ],
    offers: [
      offer("O01", "Court-side First-aid Delivery", "First-aid lunch pack", "First-aid pie", 17, 17, 3, 54, 3),
      offer("O02", "Tent Salad Run", "First-aid lunch pack", "Tent salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall First-aid Pickup", "First-aid lunch pack", "Triage water", 42, 45, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  feedZoneCyclingCarnivalLunch: {
    title: "Feed-zone cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Musette-line crate", "Feed-zone lunch pack", 15, 23, 4, ["Feed-zone pie", "Musette salad"]),
      buyer("B02", "Sticky-bottle bench", "Feed-zone lunch pack", 19, 19, 3, ["Feed-zone pie"]),
      buyer("B03", "Bottle-hand-up hamper", "Feed-zone lunch pack", 15, 44, 5, ["Musette salad", "Bottle water"]),
      buyer("B04", "Sideline cooler", "Feed-zone lunch pack", 34, 44, 2, ["Bottle water"]),
      buyer("B05", "Scoreboard trolley", "Feed-zone lunch pack", 16, 22, 4, ["Feed-zone pie", "Bottle water"]),
      buyer("B06", "Bench table", "Feed-zone lunch pack", 13, 20, 3, ["Musette salad", "Feed-zone pie"])
    ],
    offers: [
      offer("O01", "Court-side Feed-zone Delivery", "Feed-zone lunch pack", "Feed-zone pie", 17, 17, 3, 54, 3),
      offer("O02", "Musette Salad Run", "Feed-zone lunch pack", "Musette salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Feed-zone Pickup", "Feed-zone lunch pack", "Bottle water", 44, 47, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  leadOutCyclingCarnivalLunch: {
    title: "Lead-out cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Train-line crate", "Lead-out lunch pack", 17, 23, 4, ["Lead-out pie", "Train salad"]),
      buyer("B02", "Last-rider bench", "Lead-out lunch pack", 19, 19, 3, ["Lead-out pie"]),
      buyer("B03", "Sprinter-launch hamper", "Lead-out lunch pack", 15, 46, 5, ["Train salad", "Launch water"]),
      buyer("B04", "Sideline cooler", "Lead-out lunch pack", 36, 46, 2, ["Launch water"]),
      buyer("B05", "Scoreboard trolley", "Lead-out lunch pack", 16, 22, 4, ["Lead-out pie", "Launch water"]),
      buyer("B06", "Bench table", "Lead-out lunch pack", 13, 20, 3, ["Train salad", "Lead-out pie"])
    ],
    offers: [
      offer("O01", "Court-side Lead-out Delivery", "Lead-out lunch pack", "Lead-out pie", 17, 17, 3, 54, 3),
      offer("O02", "Train Salad Run", "Lead-out lunch pack", "Train salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Lead-out Pickup", "Lead-out lunch pack", "Launch water", 46, 49, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  soigneurCyclingCarnivalLunch: {
    title: "Soigneur cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Soigneur-station crate", "Soigneur lunch pack", 18, 23, 4, ["Soigneur pie", "Station salad"]),
      buyer("B02", "Cape-bag bench", "Soigneur lunch pack", 19, 19, 3, ["Soigneur pie"]),
      buyer("B03", "Rice-cake hamper", "Soigneur lunch pack", 15, 48, 5, ["Station salad", "Cake water"]),
      buyer("B04", "Sideline cooler", "Soigneur lunch pack", 37, 48, 2, ["Cake water"]),
      buyer("B05", "Scoreboard trolley", "Soigneur lunch pack", 16, 22, 4, ["Soigneur pie", "Cake water"]),
      buyer("B06", "Bench table", "Soigneur lunch pack", 13, 20, 3, ["Station salad", "Soigneur pie"])
    ],
    offers: [
      offer("O01", "Court-side Soigneur Delivery", "Soigneur lunch pack", "Soigneur pie", 17, 17, 3, 54, 3),
      offer("O02", "Station Salad Run", "Soigneur lunch pack", "Station salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Soigneur Pickup", "Soigneur lunch pack", "Cake water", 48, 51, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  domestiqueCyclingCarnivalLunch: {
    title: "Domestique cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Wheel-change crate", "Domestique lunch pack", 18, 23, 4, ["Domestique pie", "Neutral salad"]),
      buyer("B02", "Neutral-service bench", "Domestique lunch pack", 19, 19, 3, ["Domestique pie"]),
      buyer("B03", "Team-car hamper", "Domestique lunch pack", 15, 48, 5, ["Neutral salad", "Car water"]),
      buyer("B04", "Sideline cooler", "Domestique lunch pack", 38, 48, 2, ["Car water"]),
      buyer("B05", "Scoreboard trolley", "Domestique lunch pack", 17, 22, 4, ["Domestique pie", "Car water"]),
      buyer("B06", "Bench table", "Domestique lunch pack", 13, 20, 3, ["Neutral salad", "Domestique pie"])
    ],
    offers: [
      offer("O01", "Court-side Domestique Delivery", "Domestique lunch pack", "Domestique pie", 17, 17, 3, 55, 3),
      offer("O02", "Neutral Salad Run", "Domestique lunch pack", "Neutral salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Domestique Pickup", "Domestique lunch pack", "Car water", 48, 52, 1, 64, 5), fulfillment: "pickup" }
    ]
  },
  bottleHandCyclingCarnivalLunch: {
    title: "Bottle-hand cycling carnival lunch",
    currency: "AUD",
    buyers: [
      buyer("B01", "Bidon-pass crate", "Bottle-hand lunch pack", 18, 23, 4, ["Bottle-hand pie", "Bidon salad"]),
      buyer("B02", "Car-window bench", "Bottle-hand lunch pack", 19, 19, 3, ["Bottle-hand pie"]),
      buyer("B03", "Crate-lock hamper", "Bottle-hand lunch pack", 15, 48, 5, ["Bidon salad", "Crate water"]),
      buyer("B04", "Sideline cooler", "Bottle-hand lunch pack", 39, 48, 2, ["Crate water"]),
      buyer("B05", "Scoreboard trolley", "Bottle-hand lunch pack", 17, 22, 4, ["Bottle-hand pie", "Crate water"]),
      buyer("B06", "Bench table", "Bottle-hand lunch pack", 13, 20, 3, ["Bidon salad", "Bottle-hand pie"])
    ],
    offers: [
      offer("O01", "Court-side Bottle-hand Delivery", "Bottle-hand lunch pack", "Bottle-hand pie", 17, 17, 3, 55, 3),
      offer("O02", "Bidon Salad Run", "Bottle-hand lunch pack", "Bidon salad", 15, 15, 4, 42, 2),
      { ...offer("O03", "Hall Bottle-hand Pickup", "Bottle-hand lunch pack", "Crate water", 48, 53, 1, 64, 5), fulfillment: "pickup" }
    ]
  }
});

function buyer(id, label, category, quantity, maxUnitPrice, latestDeliveryDays, allowedVariants) {
  return { id, label, category, quantity, maxUnitPrice, latestDeliveryDays, allowedVariants };
}

function offer(id, merchant, category, variant, unitPrice, minimumUnits, deliveryDays, capacity, shippingPerBuyer) {
  return { id, merchant, category, variant, unitPrice, minimumUnits, deliveryDays, capacity, shippingPerBuyer };
}

export function clonePreset(name = "neighbourhood") {
  if (!Object.hasOwn(presets, name)) throw new ScenarioError(`Unknown preset: ${name}`);
  return structuredClone(presets[name]);
}

/** Bounded, detached valid states. A new edit after undo clears the redo branch. */
export function createScenarioHistory(initial) {
  const entries = [JSON.stringify(validateScenario(initial))];
  let cursor = 0;
  return {
    record(value) {
      const next = JSON.stringify(validateScenario(value));
      if (entries[cursor] === next) return;
      entries.splice(cursor + 1);
      entries.push(next);
      if (entries.length > 50) entries.shift();
      cursor = entries.length - 1;
    },
    get canUndo() { return cursor > 0; },
    get canRedo() { return cursor < entries.length - 1; },
    current() { return JSON.parse(entries[cursor]); },
    undo() { if (cursor > 0) cursor--; return this.current(); },
    redo() { if (cursor < entries.length - 1) cursor++; return this.current(); }
  };
}

export const EDGE_ROW_OPTIONS = Object.freeze(["all", "hide-first", "hide-last", "hide-first-last"]);

const EDGE_ROW_WORKSPACE_KEYS = Object.freeze(["edgeLeftoverFill", "edgeTertiaryFill", "edgeUnserved", "edgeLeftoverOnly", "edgeWinnerAllocated", "edgeUncoveredLeftover"]);

const LEGACY_EDGE_ROW_KEYS = Object.freeze({
  edgeLeftoverFill: ["hideFirstBuyerFilledByLeftoverFill", "hideLastBuyerFilledByLeftoverFill"],
  edgeTertiaryFill: ["hideFirstBuyerFilledByTertiaryFill", "hideLastBuyerFilledByTertiaryFill"],
  edgeUnserved: ["hideFirstUnservedBuyer", "hideLastUnservedBuyer"],
  edgeLeftoverOnly: ["hideFirstLeftoverOnlyBuyer", "hideLastLeftoverOnlyBuyer"],
  edgeWinnerAllocated: ["hideFirstWinnerAllocatedBuyer", "hideLastWinnerAllocatedBuyer"],
  edgeUncoveredLeftover: ["hideFirstUncoveredLeftoverBuyer", "hideLastUncoveredLeftoverBuyer"]
});

/** Reads one edge-row select, mapping legacy first/last checkbox pairs onto it. Later files win over legacy flags. */
export function edgeRowSelection(candidate, key) {
  const [firstKey, lastKey] = LEGACY_EDGE_ROW_KEYS[key];
  const selected = own(candidate, key);
  if (selected !== undefined) {
    if (!EDGE_ROW_OPTIONS.includes(selected)) {
      throw new ScenarioError(`Edge ${key} must be all, hide-first, hide-last, or hide-first-last.`);
    }
    return selected;
  }
  const first = own(candidate, firstKey);
  const last = own(candidate, lastKey);
  for (const [label, value] of [[firstKey, first], [lastKey, last]]) {
    if (value !== undefined && value !== true && value !== false) {
      throw new ScenarioError(`${label} must be true or false.`);
    }
  }
  if (first === true && last === true) return "hide-first-last";
  if (first === true) return "hide-first";
  if (last === true) return "hide-last";
  return "all";
}

export function validateWorkspace(candidate) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate) || own(candidate, "version") !== 1 || !Array.isArray(own(candidate, "rooms")) || candidate.rooms.length > 12) {
    throw new ScenarioError("Workspace must contain version 1 and at most 12 saved rooms.");
  }
  rejectUnknownFields(candidate, ["version", "rooms", "fulfillmentFilter", "hideExcludedBuyers", "hideUnwinnableOffers", "hideCoveredLeftoverRows", "hideTertiaryLeftoverRow", "hideLeftoverFillRow", "hideZeroRemainingCapacityOffers", "hideOffersWithRemainingCapacity", "hideFullyFilledBuyers", "hideBuyersWithLeftover", "hideUnservedBuyers", "hideLeftoverOnlyBuyers", "hideWinnerAllocatedBuyers", "hideBuyersFilledByLeftoverFill", "edgeLeftoverFill", "edgeTertiaryFill", "edgeUnserved", "edgeLeftoverOnly", "edgeWinnerAllocated", "edgeUncoveredLeftover", "hideLastBuyerFilledByLeftoverFill", "hideFirstBuyerFilledByLeftoverFill", "hideFirstBuyerFilledByTertiaryFill", "hideLastBuyerFilledByTertiaryFill", "hideLastUnservedBuyer", "hideFirstUnservedBuyer", "hideLastLeftoverOnlyBuyer", "hideFirstLeftoverOnlyBuyer", "hideLastWinnerAllocatedBuyer", "hideFirstWinnerAllocatedBuyer", "hideFirstUncoveredLeftoverBuyer", "hideLastUncoveredLeftoverBuyer"], "Workspace");
  const fulfillmentFilter = own(candidate, "fulfillmentFilter");
  let filter = "all";
  if (fulfillmentFilter !== undefined) {
    if (fulfillmentFilter !== "all" && fulfillmentFilter !== "shipping" && fulfillmentFilter !== "pickup") {
      throw new ScenarioError("Fulfillment filter must be all, shipping, or pickup.");
    }
    filter = fulfillmentFilter;
  }
  const hideExcludedBuyers = own(candidate, "hideExcludedBuyers");
  let hideExcluded = false;
  if (hideExcludedBuyers !== undefined) {
    if (hideExcludedBuyers !== true && hideExcludedBuyers !== false) {
      throw new ScenarioError("Hide excluded buyers must be true or false.");
    }
    hideExcluded = hideExcludedBuyers;
  }
  const hideUnwinnableOffers = own(candidate, "hideUnwinnableOffers");
  let hideUnwinnable = false;
  if (hideUnwinnableOffers !== undefined) {
    if (hideUnwinnableOffers !== true && hideUnwinnableOffers !== false) {
      throw new ScenarioError("Hide unwinnable offers must be true or false.");
    }
    hideUnwinnable = hideUnwinnableOffers;
  }
  const hideCoveredLeftoverRows = own(candidate, "hideCoveredLeftoverRows");
  let hideCoveredLeftover = false;
  if (hideCoveredLeftoverRows !== undefined) {
    if (hideCoveredLeftoverRows !== true && hideCoveredLeftoverRows !== false) {
      throw new ScenarioError("Hide covered leftover rows must be true or false.");
    }
    hideCoveredLeftover = hideCoveredLeftoverRows;
  }
  const hideTertiaryLeftoverRow = own(candidate, "hideTertiaryLeftoverRow");
  let hideTertiaryLeftover = false;
  if (hideTertiaryLeftoverRow !== undefined) {
    if (hideTertiaryLeftoverRow !== true && hideTertiaryLeftoverRow !== false) {
      throw new ScenarioError("Hide tertiary leftover row must be true or false.");
    }
    hideTertiaryLeftover = hideTertiaryLeftoverRow;
  }
  const hideLeftoverFillRow = own(candidate, "hideLeftoverFillRow");
  let hideLeftoverFill = false;
  if (hideLeftoverFillRow !== undefined) {
    if (hideLeftoverFillRow !== true && hideLeftoverFillRow !== false) {
      throw new ScenarioError("Hide leftover fill row must be true or false.");
    }
    hideLeftoverFill = hideLeftoverFillRow;
  }
  const hideZeroRemainingCapacityOffers = own(candidate, "hideZeroRemainingCapacityOffers");
  let hideZeroRemaining = false;
  if (hideZeroRemainingCapacityOffers !== undefined) {
    if (hideZeroRemainingCapacityOffers !== true && hideZeroRemainingCapacityOffers !== false) {
      throw new ScenarioError("Hide zero remaining capacity offers must be true or false.");
    }
    hideZeroRemaining = hideZeroRemainingCapacityOffers;
  }
  const hideOffersWithRemainingCapacity = own(candidate, "hideOffersWithRemainingCapacity");
  let hideRemainingCapacity = false;
  if (hideOffersWithRemainingCapacity !== undefined) {
    if (hideOffersWithRemainingCapacity !== true && hideOffersWithRemainingCapacity !== false) {
      throw new ScenarioError("Hide offers with remaining capacity must be true or false.");
    }
    hideRemainingCapacity = hideOffersWithRemainingCapacity;
  }
  const hideFullyFilledBuyers = own(candidate, "hideFullyFilledBuyers");
  let hideFullyFilled = false;
  if (hideFullyFilledBuyers !== undefined) {
    if (hideFullyFilledBuyers !== true && hideFullyFilledBuyers !== false) {
      throw new ScenarioError("Hide fully filled buyers must be true or false.");
    }
    hideFullyFilled = hideFullyFilledBuyers;
  }
  const hideBuyersWithLeftover = own(candidate, "hideBuyersWithLeftover");
  let hideLeftoverBuyers = false;
  if (hideBuyersWithLeftover !== undefined) {
    if (hideBuyersWithLeftover !== true && hideBuyersWithLeftover !== false) {
      throw new ScenarioError("Hide buyers with leftover must be true or false.");
    }
    hideLeftoverBuyers = hideBuyersWithLeftover;
  }
  const hideUnservedBuyers = own(candidate, "hideUnservedBuyers");
  let hideUnserved = false;
  if (hideUnservedBuyers !== undefined) {
    if (hideUnservedBuyers !== true && hideUnservedBuyers !== false) {
      throw new ScenarioError("Hide unserved buyers must be true or false.");
    }
    hideUnserved = hideUnservedBuyers;
  }
  const hideLeftoverOnlyBuyers = own(candidate, "hideLeftoverOnlyBuyers");
  let hideLeftoverOnly = false;
  if (hideLeftoverOnlyBuyers !== undefined) {
    if (hideLeftoverOnlyBuyers !== true && hideLeftoverOnlyBuyers !== false) {
      throw new ScenarioError("Hide leftover-only buyers must be true or false.");
    }
    hideLeftoverOnly = hideLeftoverOnlyBuyers;
  }
  const hideWinnerAllocatedBuyers = own(candidate, "hideWinnerAllocatedBuyers");
  let hideWinnerAllocated = false;
  if (hideWinnerAllocatedBuyers !== undefined) {
    if (hideWinnerAllocatedBuyers !== true && hideWinnerAllocatedBuyers !== false) {
      throw new ScenarioError("Hide winner-allocated buyers must be true or false.");
    }
    hideWinnerAllocated = hideWinnerAllocatedBuyers;
  }
  const hideBuyersFilledByLeftoverFill = own(candidate, "hideBuyersFilledByLeftoverFill");
  let hideLeftoverFillBuyers = false;
  if (hideBuyersFilledByLeftoverFill !== undefined) {
    if (hideBuyersFilledByLeftoverFill !== true && hideBuyersFilledByLeftoverFill !== false) {
      throw new ScenarioError("Hide leftover-fill buyers must be true or false.");
    }
    hideLeftoverFillBuyers = hideBuyersFilledByLeftoverFill;
  }
  const edgeLeftoverFill = edgeRowSelection(candidate, "edgeLeftoverFill");
  const edgeTertiaryFill = edgeRowSelection(candidate, "edgeTertiaryFill");
  const edgeUnserved = edgeRowSelection(candidate, "edgeUnserved");
  const edgeLeftoverOnly = edgeRowSelection(candidate, "edgeLeftoverOnly");
  const edgeWinnerAllocated = edgeRowSelection(candidate, "edgeWinnerAllocated");
  const edgeUncoveredLeftover = edgeRowSelection(candidate, "edgeUncoveredLeftover");
  return { version: 1, rooms: candidate.rooms.map(validateScenario), fulfillmentFilter: filter, hideExcludedBuyers: hideExcluded, hideUnwinnableOffers: hideUnwinnable, hideCoveredLeftoverRows: hideCoveredLeftover, hideTertiaryLeftoverRow: hideTertiaryLeftover, hideLeftoverFillRow: hideLeftoverFill, hideZeroRemainingCapacityOffers: hideZeroRemaining, hideOffersWithRemainingCapacity: hideRemainingCapacity, hideFullyFilledBuyers: hideFullyFilled, hideBuyersWithLeftover: hideLeftoverBuyers, hideUnservedBuyers: hideUnserved, hideLeftoverOnlyBuyers: hideLeftoverOnly, hideWinnerAllocatedBuyers: hideWinnerAllocated, hideBuyersFilledByLeftoverFill: hideLeftoverFillBuyers, edgeLeftoverFill, edgeTertiaryFill, edgeUnserved, edgeLeftoverOnly, edgeWinnerAllocated, edgeUncoveredLeftover };
}

export function duplicateEntry(rawScenario, kind, id) {
  const clean = validateScenario(rawScenario);
  if (!["buyers", "offers"].includes(kind)) throw new ScenarioError("Choose buyers or offers to duplicate.");
  const entries = clean[kind];
  if (entries.length >= 40) throw new ScenarioError("A room can have at most 40 entries of each kind.");
  const original = entries.find((entry) => entry.id === id);
  if (!original) throw new ScenarioError("The entry to duplicate was not found.");
  let number = 1;
  const prefix = kind === "buyers" ? "B" : "O";
  while (entries.some((entry) => entry.id === `${prefix}${String(number).padStart(2, "0")}`)) number++;
  const copy = JSON.parse(JSON.stringify(original));
  copy.id = `${prefix}${String(number).padStart(2, "0")}`;
  const label = kind === "buyers" ? "label" : "merchant";
  copy[label] = `${copy[label].slice(0, 53)} (copy)`;
  entries.push(copy);
  return clean;
}

export function copyOfferAsNewTierSet(rawScenario, offerId) {
  const clean = duplicateEntry(rawScenario, "offers", offerId);
  const source = clean.offers.find((offer) => offer.id === offerId);
  const copy = clean.offers.at(-1);
  copy.merchant = `${source.merchant.slice(0, 48)} (tier set)`;
  const previous = source.tiers?.at(-1) ?? source;
  const nextMinimum = Math.min(source.capacity, previous.minimumUnits + Math.max(1, Math.ceil((source.capacity - previous.minimumUnits) / 2)));
  const nextPrice = Math.floor(previous.unitPrice * 80) / 100;
  if (
    nextMinimum > previous.minimumUnits
    && nextPrice < previous.unitPrice
    && nextPrice >= 0
    && nextMinimum <= source.capacity
    && (source.tiers?.length ?? 0) < 8
  ) {
    copy.tiers = [...(source.tiers ?? []).map((tier) => ({ ...tier })), { minimumUnits: nextMinimum, unitPrice: nextPrice }];
  }
  return validateScenario(clean);
}

export function copyOfferAsPickup(rawScenario, offerId) {
  const clean = duplicateEntry(rawScenario, "offers", offerId);
  const source = clean.offers.find((offer) => offer.id === offerId);
  const copy = clean.offers.at(-1);
  copy.merchant = `${source.merchant.slice(0, 51)} (pickup)`;
  copy.fulfillment = "pickup";
  copy.shippingPerBuyer = 0;
  return validateScenario(clean);
}

export function filterOfferIdsByFulfillment(rawScenario, fulfillment) {
  if (fulfillment !== "all" && fulfillment !== "shipping" && fulfillment !== "pickup") {
    throw new ScenarioError("Fulfillment filter must be all, shipping, or pickup.");
  }
  const scenario = validateScenario(rawScenario);
  if (fulfillment === "all") return scenario.offers.map((offer) => offer.id);
  return scenario.offers.filter((offer) => offer.fulfillment === fulfillment).map((offer) => offer.id);
}

/** Display-only. Matching is unchanged. When hideUnwinnable is false, every offer id is returned. Locked and zero-unlock offers are omitted when true. */
export function filterOfferIdsHidingUnwinnable(rawScenario, hideUnwinnable) {
  if (hideUnwinnable !== true && hideUnwinnable !== false) {
    throw new ScenarioError("Hide unwinnable offers must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideUnwinnable) return scenario.offers.map((offer) => offer.id);
  const market = evaluateMarket(scenario);
  const unlocked = new Set(market.results.filter((result) => result.qualifies).map((result) => result.offer.id));
  return scenario.offers.filter((offer) => unlocked.has(offer.id)).map((offer) => offer.id);
}

/** Display-only. Matching is unchanged. Hides offers whose remaining capacity after the winner is zero, or unwinnable offers once a winner has allocated buyers. */
export function filterOfferIdsHidingZeroRemainingCapacity(rawScenario, hideZeroRemaining) {
  if (hideZeroRemaining !== true && hideZeroRemaining !== false) {
    throw new ScenarioError("Hide zero remaining capacity offers must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideZeroRemaining) return scenario.offers.map((offer) => offer.id);
  const market = evaluateMarket(scenario);
  const remainingIds = new Set(
    market.results
      .filter((result) => {
        const remaining = Math.max(0, result.offer.capacity - result.fulfilledUnits);
        if (remaining === 0) return false;
        if (!result.qualifies && market.winner) return false;
        return true;
      })
      .map((result) => result.offer.id)
  );
  return scenario.offers.filter((offer) => remainingIds.has(offer.id)).map((offer) => offer.id);
}

/** Display-only. Matching is unchanged. Inverse of hide zero remaining capacity: hides offers whose remaining capacity after the winner is greater than zero. */
export function filterOfferIdsHidingOffersWithRemainingCapacity(rawScenario, hideRemaining) {
  if (hideRemaining !== true && hideRemaining !== false) {
    throw new ScenarioError("Hide offers with remaining capacity must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideRemaining) return scenario.offers.map((offer) => offer.id);
  const market = evaluateMarket(scenario);
  const remainingIds = new Set(
    market.results
      .filter((result) => {
        const remaining = Math.max(0, result.offer.capacity - result.fulfilledUnits);
        return remaining === 0;
      })
      .map((result) => result.offer.id)
  );
  return scenario.offers.filter((offer) => remainingIds.has(offer.id)).map((offer) => offer.id);
}

export function acceptedVariantFilterOptions(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const seen = new Map();
  for (const buyer of scenario.buyers) {
    for (const variant of buyer.allowedVariants) {
      const key = normalizeText(variant);
      if (!seen.has(key)) seen.set(key, variant);
    }
  }
  return [...seen.values()].sort((left, right) => compareText(normalizeText(left), normalizeText(right)) || compareText(left, right));
}

export function filterBuyerIdsByAcceptedVariant(rawScenario, variant, { literal = false } = {}) {
  if (typeof variant !== "string") {
    throw new ScenarioError("Buyer variant filter must be all or an accepted variant name.");
  }
  if (variant !== "all" && variant.trim() === "") {
    throw new ScenarioError("Buyer variant filter must be all or an accepted variant name.");
  }
  const scenario = validateScenario(rawScenario);
  if (variant === "all" && !literal) return scenario.buyers.map((buyer) => buyer.id);
  const key = normalizeText(variant);
  return scenario.buyers
    .filter((buyer) => buyer.allowedVariants.some((entry) => normalizeText(entry) === key))
    .map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. When hideExcluded is false, every buyer id is returned. */
export function filterBuyerIdsHidingExcluded(rawScenario, offerId, hideExcluded) {
  if (hideExcluded !== true && hideExcluded !== false) {
    throw new ScenarioError("Hide excluded buyers must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideExcluded) return scenario.buyers.map((buyer) => buyer.id);
  if (typeof offerId !== "string" || offerId.trim() === "") {
    throw new ScenarioError("Select an existing offer to hide excluded buyers.");
  }
  const result = evaluateOffer(scenario, offerId);
  const included = new Set(
    result.buyerOutcomes.filter((outcome) => outcome.status === "included").map((outcome) => outcome.buyerId)
  );
  return scenario.buyers.filter((buyer) => included.has(buyer.id)).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides organizer buyer rows whose leftover or unfilled demand after the winner is zero. */
export function filterBuyerIdsHidingFullyFilled(rawScenario, hideFullyFilled) {
  if (hideFullyFilled !== true && hideFullyFilled !== false) {
    throw new ScenarioError("Hide fully filled buyers must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideFullyFilled) return scenario.buyers.map((buyer) => buyer.id);
  const leftover = new Set(computeResidualCoverage(scenario).leftoverBuyerIds);
  return scenario.buyers.filter((buyer) => leftover.has(buyer.id)).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Inverse of hide fully filled: hides organizer buyer rows that still have leftover after the winner. */
export function filterBuyerIdsHidingBuyersWithLeftover(rawScenario, hideBuyersWithLeftover) {
  if (hideBuyersWithLeftover !== true && hideBuyersWithLeftover !== false) {
    throw new ScenarioError("Hide buyers with leftover must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideBuyersWithLeftover) return scenario.buyers.map((buyer) => buyer.id);
  const leftover = new Set(computeResidualCoverage(scenario).leftoverBuyerIds);
  return scenario.buyers.filter((buyer) => !leftover.has(buyer.id)).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides organizer buyer rows with zero allocated units after the winner, leftover fill, and tertiary fill. */
export function filterBuyerIdsHidingUnservedBuyers(rawScenario, hideUnservedBuyers) {
  if (hideUnservedBuyers !== true && hideUnservedBuyers !== false) {
    throw new ScenarioError("Hide unserved buyers must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideUnservedBuyers) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const served = new Set(market.winner?.selectedBuyerIds ?? []);
  for (const id of coverage.secondary?.selectedBuyerIds ?? []) served.add(id);
  for (const id of coverage.tertiary?.selectedBuyerIds ?? []) served.add(id);
  return scenario.buyers.filter((buyer) => served.has(buyer.id)).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides organizer buyer rows whose allocated units came only from leftover fill and/or tertiary fill. Unserved buyers (zero units from winner, leftover fill, and tertiary fill) are not leftover-only. */
export function filterBuyerIdsHidingLeftoverOnlyBuyers(rawScenario, hideLeftoverOnlyBuyers) {
  if (hideLeftoverOnlyBuyers !== true && hideLeftoverOnlyBuyers !== false) {
    throw new ScenarioError("Hide leftover-only buyers must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideLeftoverOnlyBuyers) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  const leftoverFillIds = new Set(coverage.secondary?.selectedBuyerIds ?? []);
  const tertiaryIds = new Set(coverage.tertiary?.selectedBuyerIds ?? []);
  return scenario.buyers.filter((buyer) => {
    const leftoverOnly = !winnerIds.has(buyer.id) && (leftoverFillIds.has(buyer.id) || tertiaryIds.has(buyer.id));
    return !leftoverOnly;
  }).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides organizer buyer rows that received winner units. Leftover-only and unserved buyers stay visible. */
export function filterBuyerIdsHidingWinnerAllocatedBuyers(rawScenario, hideWinnerAllocatedBuyers) {
  if (hideWinnerAllocatedBuyers !== true && hideWinnerAllocatedBuyers !== false) {
    throw new ScenarioError("Hide winner-allocated buyers must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideWinnerAllocatedBuyers) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  return scenario.buyers.filter((buyer) => !winnerIds.has(buyer.id)).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides organizer buyer rows in leftover-fill selectedBuyerIds. Winner-allocated and unserved buyers stay visible. */
export function filterBuyerIdsHidingBuyersFilledByLeftoverFill(rawScenario, hideBuyersFilledByLeftoverFill) {
  if (hideBuyersFilledByLeftoverFill !== true && hideBuyersFilledByLeftoverFill !== false) {
    throw new ScenarioError("Hide leftover-fill buyers must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideBuyersFilledByLeftoverFill) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  const leftoverFillIds = new Set(coverage.secondary?.selectedBuyerIds ?? []);
  return scenario.buyers.filter((buyer) => {
    if (winnerIds.has(buyer.id)) return true;
    return !leftoverFillIds.has(buyer.id);
  }).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the last leftover-fill selectedBuyerIds entry. Winner-allocated, unserved, and other leftover-fill buyers stay visible. */
export function filterBuyerIdsHidingLastBuyerFilledByLeftoverFill(rawScenario, hideLastBuyerFilledByLeftoverFill) {
  if (hideLastBuyerFilledByLeftoverFill !== true && hideLastBuyerFilledByLeftoverFill !== false) {
    throw new ScenarioError("Hide last leftover-fill buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideLastBuyerFilledByLeftoverFill) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const leftoverFillIds = coverage.secondary?.selectedBuyerIds ?? [];
  const lastId = leftoverFillIds.length > 0 ? leftoverFillIds[leftoverFillIds.length - 1] : null;
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  return scenario.buyers.filter((buyer) => {
    if (winnerIds.has(buyer.id)) return true;
    if (lastId && buyer.id === lastId) return false;
    return true;
  }).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the first leftover-fill selectedBuyerIds entry. Winner-allocated, unserved, and other leftover-fill buyers stay visible. */
export function filterBuyerIdsHidingFirstBuyerFilledByLeftoverFill(rawScenario, hideFirstBuyerFilledByLeftoverFill) {
  if (hideFirstBuyerFilledByLeftoverFill !== true && hideFirstBuyerFilledByLeftoverFill !== false) {
    throw new ScenarioError("Hide first leftover-fill buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideFirstBuyerFilledByLeftoverFill) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const leftoverFillIds = coverage.secondary?.selectedBuyerIds ?? [];
  const firstId = leftoverFillIds.length > 0 ? leftoverFillIds[0] : null;
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  return scenario.buyers.filter((buyer) => {
    if (winnerIds.has(buyer.id)) return true;
    if (firstId && buyer.id === firstId) return false;
    return true;
  }).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the first tertiary-fill selectedBuyerIds entry. Winner-allocated, leftover-fill, unserved, and other tertiary-fill buyers stay visible. */
export function filterBuyerIdsHidingFirstBuyerFilledByTertiaryFill(rawScenario, hideFirstBuyerFilledByTertiaryFill) {
  if (hideFirstBuyerFilledByTertiaryFill !== true && hideFirstBuyerFilledByTertiaryFill !== false) {
    throw new ScenarioError("Hide first tertiary-fill buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideFirstBuyerFilledByTertiaryFill) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const tertiaryIds = coverage.tertiary?.selectedBuyerIds ?? [];
  const firstId = tertiaryIds.length > 0 ? tertiaryIds[0] : null;
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  return scenario.buyers.filter((buyer) => {
    if (winnerIds.has(buyer.id)) return true;
    if (firstId && buyer.id === firstId) return false;
    return true;
  }).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the last leftover-only buyer. Winner-allocated, unserved, leftover-fill, tertiary-fill, and other leftover-only buyers stay visible. Unserved buyers are not leftover-only. */
export function filterBuyerIdsHidingLastLeftoverOnlyBuyer(rawScenario, hideLastLeftoverOnlyBuyer) {
  if (hideLastLeftoverOnlyBuyer !== true && hideLastLeftoverOnlyBuyer !== false) {
    throw new ScenarioError("Hide last leftover-only buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideLastLeftoverOnlyBuyer) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  const leftoverFillIds = new Set(coverage.secondary?.selectedBuyerIds ?? []);
  const tertiaryIds = new Set(coverage.tertiary?.selectedBuyerIds ?? []);
  let lastLeftoverOnlyId = null;
  for (const buyer of scenario.buyers) {
    const leftoverOnly = !winnerIds.has(buyer.id) && (leftoverFillIds.has(buyer.id) || tertiaryIds.has(buyer.id));
    if (leftoverOnly) lastLeftoverOnlyId = buyer.id;
  }
  return scenario.buyers.filter((buyer) => buyer.id !== lastLeftoverOnlyId).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the first leftover-only buyer. Winner-allocated, unserved, leftover-fill, tertiary-fill, and other leftover-only buyers stay visible. Unserved buyers are not leftover-only. */
export function filterBuyerIdsHidingFirstLeftoverOnlyBuyer(rawScenario, hideFirstLeftoverOnlyBuyer) {
  if (hideFirstLeftoverOnlyBuyer !== true && hideFirstLeftoverOnlyBuyer !== false) {
    throw new ScenarioError("Hide first leftover-only buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideFirstLeftoverOnlyBuyer) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  const leftoverFillIds = new Set(coverage.secondary?.selectedBuyerIds ?? []);
  const tertiaryIds = new Set(coverage.tertiary?.selectedBuyerIds ?? []);
  let firstLeftoverOnlyId = null;
  for (const buyer of scenario.buyers) {
    const leftoverOnly = !winnerIds.has(buyer.id) && (leftoverFillIds.has(buyer.id) || tertiaryIds.has(buyer.id));
    if (leftoverOnly) {
      firstLeftoverOnlyId = buyer.id;
      break;
    }
  }
  return scenario.buyers.filter((buyer) => buyer.id !== firstLeftoverOnlyId).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the last winner-allocated buyer. Leftover-only, unserved, leftover-fill, tertiary-fill, and other winner-allocated buyers stay visible. */
export function filterBuyerIdsHidingLastWinnerAllocatedBuyer(rawScenario, hideLastWinnerAllocatedBuyer) {
  if (hideLastWinnerAllocatedBuyer !== true && hideLastWinnerAllocatedBuyer !== false) {
    throw new ScenarioError("Hide last winner-allocated buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideLastWinnerAllocatedBuyer) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  let lastWinnerAllocatedId = null;
  for (const buyer of scenario.buyers) {
    if (winnerIds.has(buyer.id)) lastWinnerAllocatedId = buyer.id;
  }
  return scenario.buyers.filter((buyer) => buyer.id !== lastWinnerAllocatedId).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the first winner-allocated buyer. Leftover-only, unserved, leftover-fill, tertiary-fill, and other winner-allocated buyers stay visible. */
export function filterBuyerIdsHidingFirstWinnerAllocatedBuyer(rawScenario, hideFirstWinnerAllocatedBuyer) {
  if (hideFirstWinnerAllocatedBuyer !== true && hideFirstWinnerAllocatedBuyer !== false) {
    throw new ScenarioError("Hide first winner-allocated buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideFirstWinnerAllocatedBuyer) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  let firstWinnerAllocatedId = null;
  for (const buyer of scenario.buyers) {
    if (winnerIds.has(buyer.id)) {
      firstWinnerAllocatedId = buyer.id;
      break;
    }
  }
  return scenario.buyers.filter((buyer) => buyer.id !== firstWinnerAllocatedId).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the first uncovered leftover buyer. Uncovered leftover buyers are leftover-after-winner buyers still unfilled after leftover fill and tertiary fill. Leftover-only, winner-allocated, leftover-fill, tertiary-fill, and other leftover buyers stay visible. */
export function filterBuyerIdsHidingFirstUncoveredLeftoverBuyer(rawScenario, hideFirstUncoveredLeftoverBuyer) {
  if (hideFirstUncoveredLeftoverBuyer !== true && hideFirstUncoveredLeftoverBuyer !== false) {
    throw new ScenarioError("Hide first uncovered leftover buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideFirstUncoveredLeftoverBuyer) return scenario.buyers.map((buyer) => buyer.id);
  const coverage = computeResidualCoverage(scenario);
  const leftoverIds = new Set(coverage.leftoverBuyerIds);
  const filled = new Set([
    ...(coverage.secondary?.selectedBuyerIds ?? []),
    ...(coverage.tertiary?.selectedBuyerIds ?? [])
  ]);
  let firstUncoveredLeftoverId = null;
  for (const buyer of scenario.buyers) {
    if (leftoverIds.has(buyer.id) && !filled.has(buyer.id)) {
      firstUncoveredLeftoverId = buyer.id;
      break;
    }
  }
  return scenario.buyers.filter((buyer) => buyer.id !== firstUncoveredLeftoverId).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the last uncovered leftover buyer. Uncovered leftover buyers are leftover-after-winner buyers still unfilled after leftover fill and tertiary fill. Leftover-only, winner-allocated, leftover-fill, tertiary-fill, first uncovered leftover, and other leftover buyers stay visible. */
export function filterBuyerIdsHidingLastUncoveredLeftoverBuyer(rawScenario, hideLastUncoveredLeftoverBuyer) {
  if (hideLastUncoveredLeftoverBuyer !== true && hideLastUncoveredLeftoverBuyer !== false) {
    throw new ScenarioError("Hide last uncovered leftover buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideLastUncoveredLeftoverBuyer) return scenario.buyers.map((buyer) => buyer.id);
  const coverage = computeResidualCoverage(scenario);
  const leftoverIds = new Set(coverage.leftoverBuyerIds);
  const filled = new Set([
    ...(coverage.secondary?.selectedBuyerIds ?? []),
    ...(coverage.tertiary?.selectedBuyerIds ?? [])
  ]);
  let lastUncoveredLeftoverId = null;
  for (const buyer of scenario.buyers) {
    if (leftoverIds.has(buyer.id) && !filled.has(buyer.id)) {
      lastUncoveredLeftoverId = buyer.id;
    }
  }
  return scenario.buyers.filter((buyer) => buyer.id !== lastUncoveredLeftoverId).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the first buyer with no winner, leftover-fill, or tertiary units. Winner-allocated, leftover-fill, tertiary-fill, and other unserved buyers stay visible. */
export function filterBuyerIdsHidingFirstUnservedBuyer(rawScenario, hideFirstUnservedBuyer) {
  if (hideFirstUnservedBuyer !== true && hideFirstUnservedBuyer !== false) {
    throw new ScenarioError("Hide first unserved buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideFirstUnservedBuyer) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const served = new Set(market.winner?.selectedBuyerIds ?? []);
  for (const id of coverage.secondary?.selectedBuyerIds ?? []) served.add(id);
  for (const id of coverage.tertiary?.selectedBuyerIds ?? []) served.add(id);
  let firstUnservedId = null;
  for (const buyer of scenario.buyers) {
    if (!served.has(buyer.id)) {
      firstUnservedId = buyer.id;
      break;
    }
  }
  return scenario.buyers.filter((buyer) => buyer.id !== firstUnservedId).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the last buyer with no winner, leftover-fill, or tertiary units. Winner-allocated, leftover-fill, tertiary-fill, and other unserved buyers stay visible. */
export function filterBuyerIdsHidingLastUnservedBuyer(rawScenario, hideLastUnservedBuyer) {
  if (hideLastUnservedBuyer !== true && hideLastUnservedBuyer !== false) {
    throw new ScenarioError("Hide last unserved buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideLastUnservedBuyer) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const served = new Set(market.winner?.selectedBuyerIds ?? []);
  for (const id of coverage.secondary?.selectedBuyerIds ?? []) served.add(id);
  for (const id of coverage.tertiary?.selectedBuyerIds ?? []) served.add(id);
  let lastUnservedId = null;
  for (const buyer of scenario.buyers) {
    if (!served.has(buyer.id)) lastUnservedId = buyer.id;
  }
  return scenario.buyers.filter((buyer) => buyer.id !== lastUnservedId).map((buyer) => buyer.id);
}

/** Display-only. Matching is unchanged. Hides only the last tertiary-fill selectedBuyerIds entry. Winner-allocated, leftover-fill, unserved, and other tertiary-fill buyers stay visible. */
export function filterBuyerIdsHidingLastBuyerFilledByTertiaryFill(rawScenario, hideLastBuyerFilledByTertiaryFill) {
  if (hideLastBuyerFilledByTertiaryFill !== true && hideLastBuyerFilledByTertiaryFill !== false) {
    throw new ScenarioError("Hide last tertiary-fill buyer must be true or false.");
  }
  const scenario = validateScenario(rawScenario);
  if (!hideLastBuyerFilledByTertiaryFill) return scenario.buyers.map((buyer) => buyer.id);
  const market = evaluateMarket(scenario);
  const coverage = computeResidualCoverage(scenario);
  const tertiaryIds = coverage.tertiary?.selectedBuyerIds ?? [];
  const lastId = tertiaryIds.length > 0 ? tertiaryIds[tertiaryIds.length - 1] : null;
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  return scenario.buyers.filter((buyer) => {
    if (winnerIds.has(buyer.id)) return true;
    if (lastId && buyer.id === lastId) return false;
    return true;
  }).map((buyer) => buyer.id);
}

/** Organizer counts of buyers who accept each variant. Labels, IDs, budgets, and allocations are omitted. */
export function organizerBuyerVariantCounts(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const groups = new Map();
  for (const buyer of scenario.buyers) {
    for (const variant of buyer.allowedVariants) {
      const key = normalizeText(variant);
      const current = groups.get(key) ?? { variant, buyerCount: 0, units: 0 };
      current.buyerCount += 1;
      current.units += buyer.quantity;
      groups.set(key, current);
    }
  }
  return [...groups.values()].sort((left, right) => compareText(normalizeText(left.variant), normalizeText(right.variant)) || compareText(left.variant, right.variant));
}

function sortedOffers(offers, mode) {
  if (mode !== "unitPrice" && mode !== "capacity") {
    throw new ScenarioError("Offer sort must be unit price or capacity.");
  }
  return [...offers].sort((left, right) => {
    if (mode === "unitPrice") {
      return left.unitPrice - right.unitPrice || compareText(left.id, right.id);
    }
    return right.capacity - left.capacity || compareText(left.id, right.id);
  });
}

export function previewOfferSort(rawScenario, mode) {
  const scenario = validateScenario(rawScenario);
  return sortedOffers(scenario.offers, mode).map((offer) => ({
    ...offer,
    tiers: offer.tiers ? offer.tiers.map((tier) => ({ ...tier })) : offer.tiers
  }));
}

export function applyOfferSort(rawScenario, mode) {
  const scenario = validateScenario(rawScenario);
  return validateScenario({ ...scenario, offers: sortedOffers(scenario.offers, mode) });
}

function sortedBuyers(buyers, mode) {
  if (mode !== "label" && mode !== "quantity") {
    throw new ScenarioError("Buyer sort must be label or quantity.");
  }
  return [...buyers].sort((left, right) => {
    if (mode === "label") {
      return compareText(normalizeText(left.label), normalizeText(right.label)) || compareText(left.id, right.id);
    }
    return right.quantity - left.quantity || compareText(left.id, right.id);
  });
}

export function previewBuyerSort(rawScenario, mode) {
  const scenario = validateScenario(rawScenario);
  return sortedBuyers(scenario.buyers, mode).map((buyer) => ({
    ...buyer,
    allowedVariants: [...buyer.allowedVariants]
  }));
}

export function applyBuyerSort(rawScenario, mode) {
  const scenario = validateScenario(rawScenario);
  return validateScenario({ ...scenario, buyers: sortedBuyers(scenario.buyers, mode) });
}

export function restoreRemovedBuyer(rawScenario, rawBuyer) {
  if (rawBuyer == null || typeof rawBuyer !== "object" || Array.isArray(rawBuyer)) {
    throw new ScenarioError("A removed buyer is required to restore.");
  }
  const scenario = validateScenario(rawScenario);
  if (scenario.buyers.length >= MAX_BUYERS) {
    throw new ScenarioError(`Buyers must contain at most ${MAX_BUYERS} entries.`);
  }
  const buyer = validateBuyer(rawBuyer, scenario.buyers.length);
  if (scenario.buyers.some((entry) => entry.id === buyer.id)) {
    throw new ScenarioError(`Buyer ${buyer.id} is already in the room.`);
  }
  return validateScenario({ ...scenario, buyers: [...scenario.buyers, buyer] });
}

export function restoreExampleOffers(rawScenario, name = "neighbourhood") {
  const scenario = validateScenario(rawScenario);
  const example = clonePreset(name);
  return validateScenario({
    title: scenario.title,
    currency: scenario.currency,
    buyers: scenario.buyers,
    offers: example.offers,
    planning: scenario.planning
  });
}

export function uniqueCopyTitle(title, existingTitles = []) {
  if (typeof title !== "string") throw new ScenarioError("Room name must be 1 to 80 characters.");
  if (!Array.isArray(existingTitles)) throw new ScenarioError("Existing titles must be an array.");
  for (const entry of existingTitles) {
    if (typeof entry !== "string") throw new ScenarioError("Existing titles must be strings.");
  }
  const taken = new Set(existingTitles);
  for (let number = 1; number <= 99; number += 1) {
    const suffix = number === 1 ? " (copy)" : ` (copy ${number})`;
    const maxBase = 80 - suffix.length;
    const trimmed = title.trim();
    const base = trimmed.length <= maxBase ? trimmed : trimmed.slice(0, maxBase).trim();
    const candidate = `${base}${suffix}`;
    if (candidate.length > 80) continue;
    if (!taken.has(candidate)) return candidate;
  }
  throw new ScenarioError("Could not assign a unique copy title.");
}

export function duplicateRoom(rawScenario, existingTitles = []) {
  if (!Array.isArray(existingTitles)) throw new ScenarioError("Existing titles must be an array.");
  const scenario = validateScenario(rawScenario);
  const copy = JSON.parse(JSON.stringify(scenario));
  copy.title = uniqueCopyTitle(scenario.title, [...existingTitles, scenario.title]);
  return validateScenario(copy);
}

function residualCoverageCounts(rawScenario) {
  const coverage = computeResidualCoverage(rawScenario);
  return {
    leftoverBuyers: coverage.leftoverBuyerCount,
    leftoverUnits: coverage.leftoverUnits,
    unfilledBuyers: coverage.unfilledBuyerCount,
    unfilledUnits: coverage.unfilledUnits
  };
}

function marketComparisonMetrics(market) {
  return {
    requested: market.totalRequestedUnits,
    fulfilled: market.winner?.fulfilledUnits ?? 0,
    buyers: market.winner?.deliveredBuyers ?? 0,
    cost: market.winner?.totalCost ?? null,
    winner: market.winner?.offer.merchant ?? "No qualifying offer",
    ...residualCoverageCounts(market.scenario)
  };
}

export function compareScenarios(before, after) {
  const baseline = evaluateMarket(before);
  const current = evaluateMarket(after);
  const currency = landedTotalsComparison(baseline.scenario.currency, current.scenario.currency);
  return {
    baseline: withComparableCost(marketComparisonMetrics(baseline), currency.comparable),
    current: withComparableCost(marketComparisonMetrics(current), currency.comparable),
    sameCurrency: currency.sameCurrency,
    sameDemand: JSON.stringify(baseline.scenario.buyers) === JSON.stringify(current.scenario.buyers),
    currencyWarning: currency.warning
  };
}

export function compareThreeRooms(first, second, third) {
  const rooms = [first, second, third].map((entry, index) => {
    try {
      return validateScenario(entry);
    } catch (error) {
      throw new ScenarioError(`Room ${index + 1} is invalid: ${error.message}`);
    }
  });
  const markets = rooms.map((room) => evaluateMarket(room));
  const currency = landedTotalsComparison(rooms[0].currency, rooms[1].currency);
  const thirdCurrency = landedTotalsComparison(rooms[0].currency, rooms[2].currency);
  const comparable = currency.comparable && thirdCurrency.comparable;
  const warning = comparable ? null : "These rooms use different currencies. Landed totals are not compared.";
  return {
    sameCurrency: comparable,
    currencyWarning: warning,
    rooms: rooms.map((room, index) => ({
      title: room.title,
      currency: room.currency,
      requested: markets[index].totalRequestedUnits,
      fulfilled: markets[index].winner?.fulfilledUnits ?? 0,
      buyers: markets[index].winner?.deliveredBuyers ?? 0,
      cost: comparable ? (markets[index].winner?.totalCost ?? null) : null,
      winner: markets[index].winner?.offer.merchant ?? "No qualifying offer",
      ...residualCoverageCounts(room)
    }))
  };
}

export function landedTotalsComparison(leftCurrency, rightCurrency) {
  if (typeof leftCurrency !== "string" || typeof rightCurrency !== "string") {
    throw new ScenarioError("Currency codes must be strings.");
  }
  const left = leftCurrency.trim().toUpperCase();
  const right = rightCurrency.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(left) || !/^[A-Z]{3}$/.test(right)) {
    throw new ScenarioError("Currency must be a three-letter ASCII code, such as AUD.");
  }
  const sameCurrency = left === right;
  return {
    sameCurrency,
    comparable: sameCurrency,
    warning: sameCurrency ? null : "These rooms use different currencies. Landed totals are not compared."
  };
}

function withComparableCost(metrics, comparable) {
  return { ...metrics, cost: comparable ? metrics.cost : null };
}

function publicOfferIdentitySide(result, includeLanded) {
  return {
    offerId: result.offer.id,
    merchant: result.offer.merchant,
    category: result.offer.category,
    variant: result.offer.variant,
    fulfillment: result.offer.fulfillment,
    status: result.qualifies ? "Unlocked" : "Locked",
    fulfilledUnits: result.fulfilledUnits,
    includedBuyerCount: result.deliveredBuyers,
    itemPrice: result.effectiveUnitPrice,
    landedTotal: includeLanded && result.qualifies ? result.totalCost : null
  };
}

/**
 * Merchant-facing compare of two rooms by offer id. Shared ids report
 * aggregates only. Missing ids are listed and are not filled with zeros.
 */
export function compareRoomsByOfferIdentity(leftRaw, rightRaw) {
  const left = validateScenario(leftRaw);
  const right = validateScenario(rightRaw);
  const leftMarket = evaluateMarket(left);
  const rightMarket = evaluateMarket(right);
  const currency = landedTotalsComparison(left.currency, right.currency);
  const leftIds = left.offers.map((offer) => offer.id);
  const rightIds = right.offers.map((offer) => offer.id);
  const rightSet = new Set(rightIds);
  const leftSet = new Set(leftIds);
  const leftById = new Map(leftMarket.results.map((result) => [result.offer.id, result]));
  const rightById = new Map(rightMarket.results.map((result) => [result.offer.id, result]));
  return {
    leftCurrency: left.currency,
    rightCurrency: right.currency,
    leftBuyerCount: leftMarket.buyerCount,
    rightBuyerCount: rightMarket.buyerCount,
    leftRequestedUnits: leftMarket.totalRequestedUnits,
    rightRequestedUnits: rightMarket.totalRequestedUnits,
    leftOfferCount: left.offers.length,
    rightOfferCount: right.offers.length,
    sameCurrency: currency.sameCurrency,
    currencyWarning: currency.warning,
    shared: leftIds.filter((id) => rightSet.has(id)).map((id) => ({
      offerId: id,
      left: publicOfferIdentitySide(leftById.get(id), currency.comparable),
      right: publicOfferIdentitySide(rightById.get(id), currency.comparable)
    })),
    missingFromRight: leftIds.filter((id) => !rightSet.has(id)),
    missingFromLeft: rightIds.filter((id) => !leftSet.has(id))
  };
}

export function createOfferIdentityCompareMarkdown(leftRaw, rightRaw) {
  const comparison = compareRoomsByOfferIdentity(leftRaw, rightRaw);
  const formatSide = (side) => {
    const landed = side.landedTotal === null ? "landed total omitted" : `landed ${side.landedTotal}`;
    return `${side.fulfilledUnits} units, ${side.includedBuyerCount} buyers, ${side.status}, ${landed}`;
  };
  const sharedLines = comparison.shared.length === 0
    ? ["- None."]
    : comparison.shared.map((entry) => `- ${entry.offerId} (${entry.left.merchant} / ${entry.left.variant}): left ${formatSide(entry.left)}; right ${entry.right.merchant} / ${entry.right.variant}, ${formatSide(entry.right)}.`);
  const missingRight = comparison.missingFromRight.length === 0
    ? ["- None."]
    : comparison.missingFromRight.map((id) => `- ${id}`);
  const missingLeft = comparison.missingFromLeft.length === 0
    ? ["- None."]
    : comparison.missingFromLeft.map((id) => `- ${id}`);
  const lines = [
    `# Common Cart offer identity compare`,
    ``,
    `- Left: ${comparison.leftOfferCount} offers, ${comparison.leftBuyerCount} buyers, ${comparison.leftRequestedUnits} requested units, ${comparison.leftCurrency}.`,
    `- Right: ${comparison.rightOfferCount} offers, ${comparison.rightBuyerCount} buyers, ${comparison.rightRequestedUnits} requested units, ${comparison.rightCurrency}.`,
    `- Shared offer ids: ${comparison.shared.length}.`,
    comparison.currencyWarning ? `- ${comparison.currencyWarning}` : `- Currencies match. Landed totals are shown when an offer unlocks.`,
    ``,
    `## Shared offers`,
    ...sharedLines,
    ``,
    `## Missing from right`,
    ...missingRight,
    ``,
    `## Missing from left`,
    ...missingLeft,
    ``,
    `Missing offer ids are listed and are not filled with zeros. These aggregates omit private buyer labels, IDs, budgets, and allocations.`
  ];
  return `${lines.join("\n")}\n`;
}

/** Organizer-only sum of unused item-ceiling headroom for buyers included in the winner. */
export function winnerBudgetLeftover(rawScenario) {
  const market = evaluateMarket(rawScenario);
  if (!market.winner) {
    return {
      includedBuyerCount: 0,
      unspentHeadroom: 0,
      note: "No winning offer, so there is no leftover headroom after a winner."
    };
  }
  const unspentHeadroom = market.winner.allocations.reduce((sum, allocation) => sum + Math.max(0, allocation.headroom), 0);
  return {
    includedBuyerCount: market.winner.deliveredBuyers,
    unspentHeadroom,
    note: "Organizer-only sum of included buyers' unused item-ceiling headroom after the winning allocation. Not a rebate or merchant payout."
  };
}

/** Organizer-private one-line leftover unspent item headroom. Currency and counts only. Not a rebate. */
export function createLeftoverHeadroomMarkdown(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const leftover = winnerBudgetLeftover(rawScenario);
  const amount = leftover.note.startsWith("No winning offer")
    ? "none"
    : `${scenario.currency} ${leftover.unspentHeadroom} across ${leftover.includedBuyerCount} included buyers`;
  return `Common Cart leftover unspent item headroom (organizer private): ${amount}. Not a rebate.\n`;
}

/** Explicit public projection: never serialize a Scenario or evaluation wholesale. */
export function createMerchantReport(rawScenario) {
  const market = evaluateMarket(rawScenario);
  return {
    report: "Common Cart aggregate merchant report", version: 1, currency: market.scenario.currency,
    limitations: "Synthetic simulation, not a quote or purchase. Aggregate counts can disclose information about small groups. Buyer identities, budgets and allocations are omitted.",
    requestedUnits: market.totalRequestedUnits, buyerCount: market.buyerCount,
    offers: market.ranked.map(result => ({
      merchant: result.offer.merchant, category: result.offer.category, variant: result.offer.variant,
      fulfillment: result.offer.fulfillment,
      status: result.qualifies ? "Unlocked" : "Locked", fulfilledUnits: result.fulfilledUnits,
      includedBuyerCount: result.deliveredBuyers, itemPrice: result.effectiveUnitPrice,
      landedTotal: result.qualifies ? result.totalCost : null, deliveryDays: result.offer.deliveryDays
    }))
  };
}

export function createMerchantResidualReport(rawScenario) {
  const coverage = computeResidualCoverage(rawScenario);
  const publicOffer = (entry) => entry && ({
    merchant: entry.merchant,
    category: entry.category,
    variant: entry.variant,
    fulfilledUnits: entry.fulfilledUnits,
    deliveredBuyers: entry.deliveredBuyers,
    totalCost: entry.totalCost
  });
  return {
    report: "Common Cart residual coverage (merchant aggregate)",
    version: 1,
    currency: evaluateMarket(rawScenario).scenario.currency,
    limitations: coverage.note,
    primary: publicOffer(coverage.primary),
    secondary: publicOffer(coverage.secondary),
    tertiary: publicOffer(coverage.tertiary),
    leftoverBuyerCount: coverage.leftoverBuyerCount,
    leftoverUnits: coverage.leftoverUnits,
    unfilledBuyerCount: coverage.unfilledBuyerCount,
    unfilledUnits: coverage.unfilledUnits
  };
}

export function createBuyerCsv(rawScenario, offerId) {
  const market = evaluateMarket(rawScenario);
  const result = market.results.find(entry => entry.offer.id === offerId);
  if (!result) throw new ScenarioError("Select an existing offer for the buyer report.");
  const allocations = new Map(result.allocations.map(entry => [entry.buyerId, entry]));
  const rows = [["Private buyer label", "Offer", "Currency", "Requested quantity", "Outcome", "Reasons", "Allocated quantity", "Items cost", "Shipping", "Order total", "Delivery days"]];
  for (const outcome of result.buyerOutcomes) {
    const buyer = market.scenario.buyers.find(entry => entry.id === outcome.buyerId);
    const allocation = allocations.get(outcome.buyerId);
    rows.push([buyer.label, result.offer.merchant, market.scenario.currency, buyer.quantity, outcome.status, outcome.reasons.join("; "), allocation?.quantity ?? 0, allocation?.itemsCost ?? "", allocation?.shippingCost ?? "", allocation?.totalCost ?? "", result.offer.deliveryDays]);
  }
  return rows.map(row => row.map(escapeCsvCell).join(",")).join("\r\n") + "\r\n";
}

/**
 * Organizer plan CSV: assignment rows with buyer labels, then unserved rows.
 * Organizer-private: buyer labels are included. Merchant summaries must use
 * createMerchantPlanReport instead.
 */
export function multiMerchantPlanCsv(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const plan = planPurchases(scenario);
  const buyerById = new Map(scenario.buyers.map((buyer) => [buyer.id, buyer]));
  const rows = [["Private buyer label", "Buyer", "Merchant", "Offer", "Currency", "Allocated quantity", "Unit price", "Items cost", "Shipping", "Order total", "Plan status"]];
  for (const entry of plan.assignments) {
    const offer = scenario.offers.find((item) => item.id === entry.offerId);
    for (const buyerId of entry.buyerIds) {
      const buyer = buyerById.get(buyerId);
      const items = buyer.quantity * entry.unitPrice;
      const shipping = offer.fulfillment === "pickup" ? 0 : offer.shippingPerBuyer;
      rows.push([buyer.label, buyerId, entry.merchant, entry.offerId, scenario.currency, buyer.quantity, entry.unitPrice, items, shipping, items + shipping, plan.status]);
    }
  }
  for (const entry of plan.unserved) {
    const buyer = buyerById.get(entry.buyerId);
    rows.push([buyer.label, entry.buyerId, "", "", scenario.currency, 0, "", "", "", "", `${plan.status}; unserved: ${entry.note}`]);
  }
  return rows.map(row => row.map(escapeCsvCell).join(",")).join("\r\n") + "\r\n";
}

const BUYER_CSV_HEADERS = {
  label: "label",
  "private label": "label",
  "private buyer label": "label",
  buyer: "label",
  id: "id",
  "buyer id": "id",
  category: "category",
  quantity: "quantity",
  qty: "quantity",
  "max unit price": "maxUnitPrice",
  "max item price": "maxUnitPrice",
  "latest delivery days": "latestDeliveryDays",
  "delivery by": "latestDeliveryDays",
  variants: "allowedVariants",
  "variants json": "allowedVariants",
  "max order total": "maxOrderTotal"
};

const REQUIRED_BUYER_CSV_FIELDS = ["label", "category", "quantity", "maxUnitPrice", "latestDeliveryDays", "allowedVariants"];

function spreadsheetUnsafe(text) {
  return /^[\s\u0000-\u001f]*[=+@-]/u.test(text) || /^[\t\r\n]/u.test(text);
}

function formatCsvNumber(value) {
  return String(Math.round(value * 1e8) / 1e8);
}

function escapeCsvCell(value) {
  let text = typeof value === "number" ? formatCsvNumber(value) : String(value);
  if (typeof value === "string" && spreadsheetUnsafe(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
}

export function neutralizeSpreadsheetCell(value) {
  if (typeof value !== "string") return value;
  if (value.startsWith("'") && spreadsheetUnsafe(value.slice(1))) return value.slice(1);
  return value;
}

function parseDelimitedRows(text, delimiter) {
  if (typeof delimiter !== "string" || delimiter.length !== 1) {
    throw new ScenarioError("Table delimiter must be a single character.");
  }
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  const source = text.replace(/^\uFEFF/u, "");
  for (let index = 0; index < source.length; index += 1) {
    const character = source[index];
    if (quoted) {
      if (character === '"') {
        if (source[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += character;
      }
    } else if (character === '"') {
      // A quote starts a quoted field only at the first character. An interior
      // quotation mark is part of the label, not a reason to drop the marks.
      if (cell.length === 0) quoted = true;
      else cell += character;
    } else if (character === delimiter) {
      row.push(cell);
      cell = "";
    } else if (character === "\n" || character === "\r" || character === "\u2028" || character === "\u2029") {
      // CR-only records are a real spreadsheet export. Dropping the CR merged
      // the header and every following row into one line. U+2028 and U+2029
      // are line breaks in some pastes and do the same if left inside the cell.
      if (character === "\r" && source[index + 1] === "\n") index += 1;
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }
  if (quoted) throw new ScenarioError("CSV has an unclosed quote.");
  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  const populatedRows = rows.filter((entry) => entry.some((value) => value.trim() !== ""));
  populatedRows.forEach((entry, index) => {
    if (entry.length > populatedRows[0].length) {
      throw new ScenarioError(`CSV row ${index + 1} has ${entry.length} columns, but the header has ${populatedRows[0].length}. Quote values containing the delimiter.`);
    }
  });
  return populatedRows;
}

function parseCsvRows(text) {
  return parseDelimitedRows(text, ",");
}

function buyerTableDelimiter(text) {
  const source = text.replace(/^\uFEFF/u, "").replace(/\r\n/gu, "\n").replace(/[\r\u2028\u2029]/gu, "\n");
  const firstLine = source.split("\n").find((line) => line.trim() !== "") ?? "";
  return firstLine.includes("\t") ? "\t" : ",";
}

// An ID may itself start with an apostrophe before a spreadsheet prefix.
// Escape that apostrophe on export and consume exactly one on import.
function quotedBuyerId(value) {
  return value.startsWith("'") && spreadsheetUnsafe(value.replace(/^'+/u, ""));
}

function buyersFromCsvRows(rows) {
  if (rows.length < 2) throw new ScenarioError("Buyer CSV needs a header row and at least one buyer.");
  const header = rows[0].map((value) => neutralizeSpreadsheetCell(value).trim().toLowerCase().replaceAll("_", " "));
  const columns = header.map((name) => BUYER_CSV_HEADERS[name] ?? null);
  if (columns.some((field) => field === null)) {
    const unknown = rows[0].filter((_, index) => columns[index] === null).map((value) => value.trim() || "(empty)");
    throw new ScenarioError(`Buyer CSV has unknown column: ${unknown[0]}.`);
  }
  const seenFields = new Map();
  header.forEach((name, index) => {
    const field = columns[index];
    if (!field) return;
    if (seenFields.has(field)) {
      throw new ScenarioError(`Buyer CSV column ${name} repeats ${seenFields.get(field)}.`);
    }
    seenFields.set(field, name);
  });
  for (const required of REQUIRED_BUYER_CSV_FIELDS) {
    if (!columns.includes(required)) {
      throw new ScenarioError("Buyer CSV must include label, category, quantity, max unit price, latest delivery days, and variants.");
    }
  }
  const dataRows = rows.slice(1);
  if (dataRows.length > MAX_BUYERS) throw new ScenarioError(`Buyers must contain 1 to ${MAX_BUYERS} entries.`);
  const records = dataRows.map((row) => {
    const record = {};
    for (const [columnIndex, field] of columns.entries()) {
      const value = row[columnIndex] ?? "";
      record[field] = field === "id" && quotedBuyerId(value) ? value.slice(1) : neutralizeSpreadsheetCell(value);
    }
    return record;
  });
  const buyerIds = csvRowIds(records, "buyer", "B");
  const structuredVariants = seenFields.get("allowedVariants") === "variants json";
  return records.map((record, index) => {
    const prefix = `CSV buyer ${index + 1}`;
    let variants;
    if (structuredVariants) {
      try {
        variants = JSON.parse(record.allowedVariants);
      } catch {
        throw new ScenarioError(`${prefix}: variants json must contain a JSON array of names.`);
      }
    } else {
      variants = record.allowedVariants.split(",").map((value) => value.trim()).filter(Boolean);
    }
    const buyer = {
      id: buyerIds[index],
      label: record.label,
      category: record.category,
      quantity: record.quantity,
      maxUnitPrice: record.maxUnitPrice,
      latestDeliveryDays: record.latestDeliveryDays,
      allowedVariants: variants
    };
    const total = String(record.maxOrderTotal ?? "").trim();
    if (total !== "") buyer.maxOrderTotal = record.maxOrderTotal;
    try {
      return validateBuyer(buyer, index);
    } catch (error) {
      throw new ScenarioError(`${prefix}: ${error.message.replace(/^Buyer \d+\s/u, "")}`);
    }
  });
}

export function parseBuyerCsv(text) {
  if (typeof text !== "string") throw new ScenarioError("Buyer CSV must be text.");
  if (text.trim() === "") throw new ScenarioError("Buyer CSV is empty.");
  return buyersFromCsvRows(parseCsvRows(text));
}

export function parseBuyerTable(text) {
  if (typeof text !== "string") throw new ScenarioError("Buyer CSV must be text.");
  if (text.trim() === "") throw new ScenarioError("Buyer CSV is empty.");
  const delimiter = buyerTableDelimiter(text);
  return buyersFromCsvRows(parseDelimitedRows(text, delimiter));
}

export function importBuyersFromCsv(rawScenario, text) {
  const scenario = validateScenario(rawScenario);
  const buyers = parseBuyerCsv(text);
  if (buyers.length < 1) throw new ScenarioError("Buyer CSV needs a header row and at least one buyer.");
  return validateScenario({ ...scenario, buyers, planning: planningForBuyers(scenario.planning, buyers) });
}

export function importBuyersFromTable(rawScenario, text) {
  const scenario = validateScenario(rawScenario);
  const buyers = parseBuyerTable(text);
  if (buyers.length < 1) throw new ScenarioError("Buyer CSV needs a header row and at least one buyer.");
  return validateScenario({ ...scenario, buyers, planning: planningForBuyers(scenario.planning, buyers) });
}

export function buyerCsvTemplate() {
  return "label,category,quantity,max unit price,latest delivery days,variants,max order total\r\n";
}

/** Organizer-only buyer rows using the same columns as import. Formula-safe. Private labels and budgets included. */
export function createOrganizerBuyerCsv(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const structuredVariants = scenario.buyers.some(buyer => buyer.allowedVariants.some(name => name.includes(",")));
  const rows = [["label", "category", "quantity", "max unit price", "latest delivery days",
    structuredVariants ? "variants json" : "variants", "max order total", "id"]];
  for (const buyer of scenario.buyers) {
    rows.push([
      buyer.label,
      buyer.category,
      buyer.quantity,
      buyer.maxUnitPrice,
      buyer.latestDeliveryDays,
      structuredVariants ? JSON.stringify(buyer.allowedVariants) : buyer.allowedVariants.join(", "),
      Object.hasOwn(buyer, "maxOrderTotal") ? buyer.maxOrderTotal : "",
      quotedBuyerId(buyer.id) ? "'" + buyer.id : buyer.id
    ]);
  }
  return `${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}\r\n`;
}

const OFFER_CSV_HEADERS = {
  name: "merchant",
  merchant: "merchant",
  capacity: "capacity",
  "unit price": "unitPrice",
  price: "unitPrice",
  shipping: "shippingPerBuyer",
  "shipping per buyer": "shippingPerBuyer",
  fulfillment: "fulfillment",
  variants: "variant",
  variant: "variant",
  category: "category",
  minimum: "minimumUnits",
  "minimum units": "minimumUnits",
  delivery: "deliveryDays",
  "delivery days": "deliveryDays",
  tiers: "tiers",
  "price tiers": "tiers",
  id: "id",
  "offer id": "id"
};

const OFFER_CSV_EXPORT_HEADER = ["name", "capacity", "unit price", "shipping", "fulfillment", "variants", "category", "minimum", "delivery", "tiers", "id"];

const REQUIRED_OFFER_CSV_FIELDS = ["merchant", "capacity", "unitPrice", "shippingPerBuyer", "fulfillment", "variant"];

export function parseOfferCsv(text, defaults = {}) {
  if (defaults && (typeof defaults !== "object" || Array.isArray(defaults))) {
    throw new ScenarioError("Offer CSV defaults must be an object.");
  }
  rejectUnknownFields(defaults ?? {}, ["category", "minimumUnits", "deliveryDays"], "Offer CSV defaults");
  if (typeof text !== "string") throw new ScenarioError("Offer CSV must be text.");
  if (text.trim() === "") throw new ScenarioError("Offer CSV is empty.");
  const rows = parseCsvRows(text);
  if (rows.length < 2) throw new ScenarioError("Offer CSV needs a header row and at least one offer.");
  const header = rows[0].map((value) => neutralizeSpreadsheetCell(value).trim().toLowerCase().replaceAll("_", " "));
  const columns = header.map((name) => OFFER_CSV_HEADERS[name] ?? null);
  if (columns.some((field) => field === null)) {
    const unknown = rows[0].filter((_, index) => columns[index] === null).map((value) => value.trim() || "(empty)");
    throw new ScenarioError(`Offer CSV has unknown column: ${unknown[0]}.`);
  }
  const seenFields = new Map();
  header.forEach((name, index) => {
    const field = columns[index];
    if (!field) return;
    if (seenFields.has(field)) {
      throw new ScenarioError(`Offer CSV column ${name} repeats ${seenFields.get(field)}.`);
    }
    seenFields.set(field, name);
  });
  for (const required of REQUIRED_OFFER_CSV_FIELDS) {
    if (!columns.includes(required)) {
      throw new ScenarioError("Offer CSV must include name, capacity, unit price, shipping, fulfillment, and variants.");
    }
  }
  const dataRows = rows.slice(1);
  if (dataRows.length < 1 || dataRows.length > MAX_OFFERS) {
    throw new ScenarioError(`Offers must contain 1 to ${MAX_OFFERS} entries.`);
  }
  const categoryDefault = defaults?.category ?? "Product";
  const minimumDefault = defaults?.minimumUnits ?? 1;
  const deliveryDefault = defaults?.deliveryDays ?? 7;
  const records = dataRows.map((row) => {
    const record = {};
    for (const [columnIndex, field] of columns.entries()) {
      if (!field) continue;
      record[field] = neutralizeSpreadsheetCell(row[columnIndex] ?? "");
    }
    return record;
  });
  const offerIds = csvRowIds(records, "offer", "O");
  return records.map((record, index) => {
    const prefix = `CSV offer ${index + 1}`;
    const fulfillmentText = String(record.fulfillment ?? "").trim().toLowerCase();
    let tiers;
    try {
      tiers = offerCsvTiers(record.tiers);
    } catch (error) {
      throw new ScenarioError(`${prefix}: ${error.message}`);
    }
    const offer = {
      id: offerIds[index],
      merchant: record.merchant,
      category: String(record.category ?? "").trim() === "" ? categoryDefault : record.category,
      variant: record.variant,
      unitPrice: record.unitPrice,
      minimumUnits: String(record.minimumUnits ?? "").trim() === "" ? minimumDefault : record.minimumUnits,
      deliveryDays: String(record.deliveryDays ?? "").trim() === "" ? deliveryDefault : record.deliveryDays,
      capacity: record.capacity,
      shippingPerBuyer: record.shippingPerBuyer,
      fulfillment: fulfillmentText
    };
    if (tiers !== undefined) offer.tiers = tiers;
    try {
      return validateOffer(offer, index);
    } catch (error) {
      throw new ScenarioError(`${prefix}: ${error.message.replace(/^Offer \d+\s/u, "")}`);
    }
  });
}

// Reserve all explicit IDs before numbering blank cells in input order.
function csvRowIds(records, kind, prefix) {
  const explicit = new Map();
  records.forEach((record, index) => {
    const id = String(record.id ?? "").trim();
    if (id === "") return;
    if (explicit.has(id)) {
      throw new ScenarioError(`CSV ${kind} ${index + 1}: id ${id} repeats CSV ${kind} ${explicit.get(id) + 1}.`);
    }
    explicit.set(id, index);
  });
  let next = 1;
  return records.map((record) => {
    const id = String(record.id ?? "").trim();
    if (id !== "") return record.id;
    let generated = `${prefix}${String(next).padStart(2, "0")}`;
    while (explicit.has(generated)) {
      next += 1;
      generated = `${prefix}${String(next).padStart(2, "0")}`;
    }
    next += 1;
    return generated;
  });
}

/**
 * Price tiers from a `minimum@unit price` cell, pairs separated by `;` so a
 * thousands separator such as `1,000@20` stays inside one pair. A blank cell
 * means no tiers. validateOffer applies the numeric and ordering rules.
 */
function offerCsvTiers(cell) {
  const text = String(cell ?? "").trim();
  if (text === "") return undefined;
  return text.split(";").map((pair, tierIndex) => {
    const parts = pair.trim().split("@").map((part) => part.trim());
    if (parts.length !== 2 || parts[0] === "" || parts[1] === "") {
      throw new ScenarioError(`tier ${tierIndex + 1} must be minimum@unit price.`);
    }
    return { minimumUnits: parts[0], unitPrice: parts[1] };
  });
}

function formatOfferCsvTiers(tiers) {
  return (tiers ?? []).map((tier) => `${formatCsvNumber(tier.minimumUnits)}@${formatCsvNumber(tier.unitPrice)}`).join("; ");
}

export function importOffersFromCsv(rawScenario, text) {
  const scenario = validateScenario(rawScenario);
  const offers = parseOfferCsv(text, {
    category: scenario.buyers[0]?.category ?? scenario.offers[0]?.category ?? "Product"
  });
  return validateScenario({ ...scenario, offers });
}

export function offerCsvTemplate() {
  return "name,capacity,unit price,shipping,fulfillment,variants\r\n";
}

/**
 * Merchant-facing offer rows with every offer term: the six template columns,
 * then category, minimum, delivery, price tiers and offer id, so the file
 * imports back unchanged. Formula-safe. Omits buyer IDs, labels, budgets, and
 * allocations.
 */
export function createOfferCsv(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const rows = [OFFER_CSV_EXPORT_HEADER];
  for (const offer of scenario.offers) {
    rows.push([
      offer.merchant,
      offer.capacity,
      offer.unitPrice,
      offer.shippingPerBuyer,
      offer.fulfillment,
      offer.variant,
      offer.category,
      offer.minimumUnits,
      offer.deliveryDays,
      formatOfferCsvTiers(offer.tiers),
      offer.id
    ]);
  }
  return `${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}\r\n`;
}

export function createOrganizerBriefing(rawScenario) {
  const market = evaluateMarket(rawScenario);
  const residual = computeResidualCoverage(rawScenario);
  const leftover = winnerBudgetLeftover(rawScenario);
  const winner = market.winner;
  const gap = winner ? unitsToNextTier(rawScenario, winner.offer.id) : null;
  const excludedCount = winner
    ? winner.buyerOutcomes.filter((outcome) => outcome.status !== "included").length
    : market.buyerCount;
  const lines = [
    `# Common Cart organizer briefing`,
    ``,
    `- Room: ${market.scenario.title}`,
    `- Currency: ${market.scenario.currency}`,
    `- Requested units: ${market.totalRequestedUnits}`,
    `- Buyers in the room: ${market.buyerCount}`,
    `- Categories: ${market.categoryCount}`,
    ``,
    `## Winning offer`,
    winner
      ? [
        `- Merchant: ${winner.offer.merchant}`,
        `- Category: ${winner.offer.category}`,
        `- Variant: ${winner.offer.variant}`,
        `- Fulfillment: ${winner.offer.fulfillment}`,
        `- Fulfilled units: ${winner.fulfilledUnits}`,
        `- Included buyers: ${winner.deliveredBuyers}`,
        `- Item price: ${winner.effectiveUnitPrice}`,
        `- Landed total: ${winner.totalCost}`,
        `- Group headroom: ${winner.savings}`,
        `- Excluded buyers: ${excludedCount}`
      ].join("\n")
      : `- No qualifying offer. ${excludedCount} buyers remain unfilled.`,
    ``,
    `## Next cheaper tier`,
    gap
      ? [
        `- Reachable with current buyers: ${gap.reachable ? "yes" : "no"}`,
        `- Units still needed: ${gap.unitsNeeded === null ? "none" : gap.unitsNeeded}`,
        `- Next minimum: ${gap.nextMinimum === null ? "none" : gap.nextMinimum}`,
        `- Excluded buyers who could add units: ${gap.supplierBuyerCount} (${gap.supplierUnits} units)`,
        `- Note: ${gap.reason}`
      ].join("\n")
      : `- No winning offer to inspect.`,
    ``,
    `## Residual coverage`,
    `- ${residual.note}`,
    residual.secondary
      ? `- Leftover fill: ${residual.secondary.merchant} / ${residual.secondary.variant}, ${residual.secondary.fulfilledUnits} units, ${residual.secondary.deliveredBuyers} buyers.`
      : `- Leftover fill: none.`,
    residual.tertiary
      ? `- Tertiary fill: ${residual.tertiary.merchant} / ${residual.tertiary.variant}, ${residual.tertiary.fulfilledUnits} units, ${residual.tertiary.deliveredBuyers} buyers.`
      : `- Tertiary fill: none.`,
    `- Leftover after winner: ${residual.leftoverBuyerCount} buyers, ${residual.leftoverUnits} units.`,
    `- Still unfilled: ${residual.unfilledBuyerCount} buyers, ${residual.unfilledUnits} units.`,
    `- Unspent item headroom after winner: ${leftover.unspentHeadroom}`,
    `- ${leftover.note}`,
    ``,
    `This briefing is a planning aid. It omits private buyer labels, IDs, budgets, and allocations.`
  ];
  return `${lines.join("\n")}\n`;
}

/** Merchant-safe winner totals. Aggregates only. Omits buyer IDs, labels, budgets, and allocations. */
export function createWinnerAggregatesMarkdown(rawScenario) {
  const market = evaluateMarket(rawScenario);
  const residual = computeResidualCoverage(rawScenario);
  const winner = market.winner;
  const lines = [
    `# Common Cart winner aggregates`,
    ``,
    `- Currency: ${market.scenario.currency}`,
    `- Requested units: ${market.totalRequestedUnits}`,
    `- Buyers in the room: ${market.buyerCount}`,
    `- Categories: ${market.categoryCount}`,
    ``,
    `## Winning offer`,
    winner
      ? [
        `- Merchant: ${winner.offer.merchant}`,
        `- Category: ${winner.offer.category}`,
        `- Variant: ${winner.offer.variant}`,
        `- Fulfillment: ${winner.offer.fulfillment}`,
        `- Fulfilled units: ${winner.fulfilledUnits}`,
        `- Included buyers: ${winner.deliveredBuyers}`,
        `- Item price: ${winner.effectiveUnitPrice}`,
        `- Landed total: ${winner.totalCost}`,
        `- Group headroom: ${winner.savings}`,
        `- Fulfillment rate: ${winner.fulfillmentRate}`
      ].join("\n")
      : `- No qualifying offer.`,
    ``,
    `## Residual coverage`,
    `- Leftover after winner: ${residual.leftoverBuyerCount} buyers, ${residual.leftoverUnits} units.`,
    `- Still unfilled: ${residual.unfilledBuyerCount} buyers, ${residual.unfilledUnits} units.`,
    residual.secondary
      ? `- Leftover fill: ${residual.secondary.merchant} / ${residual.secondary.variant}, ${residual.secondary.fulfilledUnits} units, ${residual.secondary.deliveredBuyers} buyers.`
      : `- Leftover fill: none.`,
    residual.tertiary
      ? `- Tertiary fill: ${residual.tertiary.merchant} / ${residual.tertiary.variant}, ${residual.tertiary.fulfilledUnits} units, ${residual.tertiary.deliveredBuyers} buyers.`
      : `- Tertiary fill: none.`,
    ``,
    `These aggregates omit private buyer labels, IDs, budgets, and allocations.`
  ];
  return `${lines.join("\n")}\n`;
}

/** Organizer leftover table. Counts and merchant labels only. No buyer IDs, labels, budgets, or allocations. */
export function leftoverCoverageRows(rawScenario) {
  const coverage = computeResidualCoverage(rawScenario);
  return [
    {
      id: "leftover-after-winner",
      stage: "Leftover after winner",
      merchant: coverage.primary?.merchant ?? "None",
      buyerCount: coverage.leftoverBuyerCount,
      units: coverage.leftoverUnits,
      uncovered: false,
      covered: coverage.leftoverBuyerCount === 0
    },
    {
      id: "leftover-fill",
      stage: "Leftover fill",
      merchant: coverage.secondary?.merchant ?? "None",
      buyerCount: coverage.secondary ? coverage.secondary.deliveredBuyers : 0,
      units: coverage.secondary ? coverage.secondary.fulfilledUnits : 0,
      uncovered: false,
      covered: Boolean(coverage.secondary)
    },
    {
      id: "tertiary-fill",
      stage: "Tertiary fill",
      merchant: coverage.tertiary?.merchant ?? "None",
      buyerCount: coverage.tertiary ? coverage.tertiary.deliveredBuyers : 0,
      units: coverage.tertiary ? coverage.tertiary.fulfilledUnits : 0,
      uncovered: false,
      covered: Boolean(coverage.tertiary)
    },
    {
      id: "uncovered-leftover",
      stage: "Uncovered leftover",
      merchant: "None",
      buyerCount: coverage.unfilledBuyerCount,
      units: coverage.unfilledUnits,
      uncovered: coverage.leftoverBuyerCount > 0,
      covered: coverage.unfilledBuyerCount === 0
    }
  ];
}

/** Display-only leftover table filter. Matching is unchanged. */
export function filterLeftoverCoverageRowsHidingCovered(rawScenario, hideCovered) {
  if (hideCovered !== true && hideCovered !== false) {
    throw new ScenarioError("Hide covered leftover rows must be true or false.");
  }
  const rows = leftoverCoverageRows(rawScenario);
  if (!hideCovered) return rows;
  return rows.filter((row) => !row.covered);
}

/** Display-only leftover table filter. Matching is unchanged. */
export function filterLeftoverCoverageRowsHidingTertiary(rawScenario, hideTertiary) {
  if (hideTertiary !== true && hideTertiary !== false) {
    throw new ScenarioError("Hide tertiary leftover row must be true or false.");
  }
  const rows = leftoverCoverageRows(rawScenario);
  if (!hideTertiary) return rows;
  return rows.filter((row) => row.id !== "tertiary-fill");
}

/** Display-only leftover table filter. Matching is unchanged. Hides the leftover-fill coverage row when present. */
export function filterLeftoverCoverageRowsHidingLeftoverFill(rawScenario, hideLeftoverFill) {
  if (hideLeftoverFill !== true && hideLeftoverFill !== false) {
    throw new ScenarioError("Hide leftover fill row must be true or false.");
  }
  const rows = leftoverCoverageRows(rawScenario);
  if (!hideLeftoverFill) return rows;
  return rows.filter((row) => row.id !== "leftover-fill");
}

/** Organizer-private leftover Markdown. Buyer counts and units after the winner, including tertiary fill. */
export function createLeftoverCoverageMarkdown(rawScenario) {
  const coverage = computeResidualCoverage(rawScenario);
  const rows = leftoverCoverageRows(rawScenario);
  const lines = [
    `# Common Cart leftover residual coverage (organizer private)`,
    ``,
    `This Markdown is organizer-private. It is not a merchant export.`,
    ``,
    `- Winning merchant: ${coverage.primary?.merchant ?? "None unlocked"}`,
    `- Leftover after winner: ${coverage.leftoverBuyerCount} buyers, ${coverage.leftoverUnits} units.`,
    coverage.secondary
      ? `- Leftover fill: ${coverage.secondary.merchant} / ${coverage.secondary.variant}, ${coverage.secondary.fulfilledUnits} units, ${coverage.secondary.deliveredBuyers} buyers.`
      : `- Leftover fill: none.`,
    coverage.tertiary
      ? `- Tertiary fill: ${coverage.tertiary.merchant} / ${coverage.tertiary.variant}, ${coverage.tertiary.fulfilledUnits} units, ${coverage.tertiary.deliveredBuyers} buyers.`
      : `- Tertiary fill: none.`,
    `- Still unfilled: ${coverage.unfilledBuyerCount} buyers, ${coverage.unfilledUnits} units.`,
    `- ${coverage.note}`,
    ``,
    `| Stage | Merchant | Buyers | Units |`,
    `| --- | --- | --- | --- |`,
    ...rows.map((row) => `| ${markdownTableCell(row.stage)} | ${markdownTableCell(row.merchant)} | ${row.buyerCount} | ${row.units} |`),
    ``,
    `Buyer counts and units only. Labels, IDs, budgets, and allocations are omitted.`
  ];
  return `${lines.join("\n")}\n`;
}

/** Organizer-private one-line requested units. Count only. Not a merchant export. */
export function createRequestedUnitsMarkdown(rawScenario) {
  const market = evaluateMarket(rawScenario);
  return `Common Cart requested units (organizer private): ${market.totalRequestedUnits}. Not a merchant export.\n`;
}

/** Organizer leftover buyer rows after the winner. Private labels. Not a merchant export. */
export function organizerLeftoverRows(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const coverage = computeResidualCoverage(rawScenario);
  const buyers = new Map(scenario.buyers.map((buyer) => [buyer.id, buyer]));
  const secondary = new Set(coverage.secondary?.selectedBuyerIds ?? []);
  const tertiary = new Set(coverage.tertiary?.selectedBuyerIds ?? []);
  return coverage.leftoverBuyerIds.map((id) => {
    const buyer = buyers.get(id);
    if (secondary.has(id)) {
      return { label: buyer.label, quantity: buyer.quantity, status: "Leftover fill", uncovered: false };
    }
    if (tertiary.has(id)) {
      return { label: buyer.label, quantity: buyer.quantity, status: "Tertiary fill", uncovered: false };
    }
    return { label: buyer.label, quantity: buyer.quantity, status: "Uncovered leftover", uncovered: true };
  });
}

/** Organizer-private winner inspector Markdown. Winning offer label, leftover counts, and residual coverage. */
export function createWinnerInspectorSummaryMarkdown(rawScenario) {
  const market = evaluateMarket(rawScenario);
  const coverage = computeResidualCoverage(rawScenario);
  const winner = market.winner;
  const lines = [
    `# Common Cart winner inspector summary (organizer private)`,
    ``,
    `This Markdown is organizer-private. It is not a merchant export.`,
    ``,
    `## Winning offer`,
    winner
      ? [
        `- Offer: ${winner.offer.merchant} / ${winner.offer.variant}`,
        `- Fulfilled units: ${winner.fulfilledUnits}`,
        `- Included buyers: ${winner.deliveredBuyers}`,
        `- Fulfillment: ${winner.offer.fulfillment}`
      ].join("\n")
      : `- No qualifying offer.`,
    ``,
    `## Leftover after winner`,
    `- Leftover buyers: ${coverage.leftoverBuyerCount}`,
    `- Leftover units: ${coverage.leftoverUnits}`,
    `- Still unfilled buyers: ${coverage.unfilledBuyerCount}`,
    `- Still unfilled units: ${coverage.unfilledUnits}`,
    ``,
    `## Residual coverage`,
    `- ${coverage.note}`,
    coverage.secondary
      ? `- Leftover fill: ${coverage.secondary.merchant} / ${coverage.secondary.variant}, ${coverage.secondary.fulfilledUnits} units, ${coverage.secondary.deliveredBuyers} buyers.`
      : `- Leftover fill: none.`,
    coverage.tertiary
      ? `- Tertiary fill: ${coverage.tertiary.merchant} / ${coverage.tertiary.variant}, ${coverage.tertiary.fulfilledUnits} units, ${coverage.tertiary.deliveredBuyers} buyers.`
      : `- Tertiary fill: none.`,
    ``,
    `Buyer identities, IDs, budgets, and allocations are omitted.`
  ];
  return `${lines.join("\n")}\n`;
}

function leftoverOnlyAllocatedIds(rawScenario) {
  const coverage = computeResidualCoverage(rawScenario);
  const market = evaluateMarket(rawScenario);
  const winnerIds = new Set(market.winner?.selectedBuyerIds ?? []);
  const leftoverOnly = new Set();
  for (const id of [...(coverage.secondary?.selectedBuyerIds ?? []), ...(coverage.tertiary?.selectedBuyerIds ?? [])]) {
    if (!winnerIds.has(id)) leftoverOnly.add(id);
  }
  return leftoverOnly;
}

function leftoverOnlyAllocatedCount(rawScenario) {
  return leftoverOnlyAllocatedIds(rawScenario).size;
}

function leftoverOnlyAllocatedUnits(rawScenario) {
  const leftoverOnly = leftoverOnlyAllocatedIds(rawScenario);
  const scenario = validateScenario(rawScenario);
  let units = 0;
  for (const buyer of scenario.buyers) {
    if (leftoverOnly.has(buyer.id)) units += buyer.quantity;
  }
  return units;
}

function leftoverOnlyAllocatedMaximum(rawScenario) {
  const leftoverOnly = leftoverOnlyAllocatedIds(rawScenario);
  const scenario = validateScenario(rawScenario);
  let maximum = 0;
  for (const buyer of scenario.buyers) {
    if (leftoverOnly.has(buyer.id) && buyer.quantity > maximum) maximum = buyer.quantity;
  }
  return maximum;
}

function leftoverOnlyAllocatedMinimum(rawScenario) {
  const leftoverOnly = leftoverOnlyAllocatedIds(rawScenario);
  const scenario = validateScenario(rawScenario);
  let minimum = null;
  for (const buyer of scenario.buyers) {
    if (leftoverOnly.has(buyer.id) && (minimum === null || buyer.quantity < minimum)) minimum = buyer.quantity;
  }
  return minimum ?? 0;
}

function leftoverOnlyAllocatedHeadroom(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const coverage = computeResidualCoverage(scenario);
  if (!coverage.secondary) return 0;
  const leftoverOffer = scenario.offers.find((offer) => offer.id === coverage.secondary.offerId);
  if (!leftoverOffer) return 0;
  return leftoverOffer.capacity - coverage.secondary.fulfilledUnits;
}

function leftoverOnlyAllocatedCapacity(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const coverage = computeResidualCoverage(scenario);
  if (!coverage.secondary) return 0;
  const leftoverOffer = scenario.offers.find((offer) => offer.id === coverage.secondary.offerId);
  if (!leftoverOffer) return 0;
  return leftoverOffer.capacity;
}

function leftoverOnlyAllocatedUnitPrice(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const coverage = computeResidualCoverage(scenario);
  if (!coverage.secondary) return 0;
  const leftoverOffer = scenario.offers.find((offer) => offer.id === coverage.secondary.offerId);
  if (!leftoverOffer) return 0;
  return leftoverOffer.unitPrice;
}

/** Organizer-private leftover-fill evidence: the fill summary plus every single-field fact in one document. Not a merchant export. */
export function leftoverFillEvidenceToMarkdown(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const coverage = computeResidualCoverage(scenario);
  const secondary = coverage.secondary;
  const leftoverOffer = secondary ? scenario.offers.find((offer) => offer.id === secondary.offerId) : undefined;
  const fulfillment = leftoverOffer?.fulfillment === "pickup" ? "pickup" : "shipping";
  const lines = [
    `# Common Cart leftover fill evidence (organizer private)`,
    ``,
    `This Markdown is organizer-private. Not a merchant export.`,
    ``,
    `- Summary: ${secondary ? `${secondary.merchant}, ${secondary.deliveredBuyers} buyers, ${secondary.fulfilledUnits} units` : "none"}.`,
    `- Units: ${secondary ? String(secondary.fulfilledUnits) : "none"}.`,
    `- Merchant: ${secondary?.merchant ?? "none"}.`,
    `- Offer: ${secondary ? `${secondary.merchant} / ${secondary.variant}` : "none"}.`,
    `- Remaining capacity: ${secondary ? String(leftoverOffer ? Math.max(0, leftoverOffer.capacity - secondary.fulfilledUnits) : 0) : "none"}.`,
    `- Fulfillment: ${secondary ? fulfillment : "none"}.`,
    `- Delivery days: ${secondary ? String(leftoverOffer ? leftoverOffer.deliveryDays : 0) : "none"}.`,
    `- Pickup days: ${secondary && leftoverOffer?.fulfillment === "pickup" ? String(leftoverOffer.deliveryDays) : "none"}.`,
    `- Minimum units: ${secondary ? String(leftoverOffer ? leftoverOffer.minimumUnits : 0) : "none"}.`,
    `- Offer capacity: ${secondary ? String(leftoverOffer ? leftoverOffer.capacity : 0) : "none"}.`,
    ``,
    `Counts and merchant labels only. Buyer identities, IDs, budgets, and allocations are omitted.`
  ];
  return `${lines.join("\n")}\n`;
}

/** Organizer-private uncovered-leftover evidence: the counts document plus every one-line fact. Not a merchant export. */
export function uncoveredLeftoverEvidenceToMarkdown(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const coverage = computeResidualCoverage(scenario);
  const present = coverage.leftoverBuyerCount > 0;
  const leftoverOffer = coverage.secondary ? scenario.offers.find((offer) => offer.id === coverage.secondary.offerId) : undefined;
  const lines = [
    `# Common Cart uncovered leftover evidence (organizer private)`,
    ``,
    `This Markdown is organizer-private. Not a merchant export.`,
    ``,
    `- Uncovered leftover buyers: ${coverage.unfilledBuyerCount}`,
    `- Uncovered leftover units: ${coverage.unfilledUnits}`,
    `- Units: ${present ? String(coverage.unfilledUnits) : "none"}.`,
    `- Remaining: ${present ? String(coverage.unfilledUnits) : "none"}.`,
    `- Count: ${present ? String(coverage.unfilledBuyerCount) : "none"}.`,
    `- Leftover-fill offer capacity: ${coverage.secondary ? String(leftoverOffer ? leftoverOffer.capacity : 0) : "none"}.`,
    `- Leftover-fill offer minimum: ${coverage.secondary ? String(leftoverOffer ? leftoverOffer.minimumUnits : 0) : "none"}.`,
    ``,
    `Counts and units only. Labels, IDs, budgets, and allocations are omitted.`
  ];
  return `${lines.join("\n")}\n`;
}

/** Organizer-private leftover-only evidence: every leftover-only one-line fact in one document. Not a merchant export. */
export function leftoverOnlyEvidenceToMarkdown(rawScenario) {
  const coverage = computeResidualCoverage(rawScenario);
  const present = coverage.leftoverBuyerCount > 0;
  const value = (amount) => present ? String(amount(rawScenario)) : "none";
  const lines = [
    `# Common Cart leftover-only evidence (organizer private)`,
    ``,
    `This Markdown is organizer-private. Not a merchant export.`,
    ``,
    `- Count: ${value(leftoverOnlyAllocatedCount)}.`,
    `- Remaining units: ${value(leftoverOnlyAllocatedUnits)}.`,
    `- Maximum buyer quantity: ${value(leftoverOnlyAllocatedMaximum)}.`,
    `- Minimum buyer quantity: ${value(leftoverOnlyAllocatedMinimum)}.`,
    `- Headroom: ${value(leftoverOnlyAllocatedHeadroom)}.`,
    `- Allocated units: ${value(leftoverOnlyAllocatedUnits)}.`,
    `- Offer capacity: ${value(leftoverOnlyAllocatedCapacity)}.`,
    `- Offer unit price: ${value(leftoverOnlyAllocatedUnitPrice)}.`,
    ``,
    `Counts only. Labels, IDs, budgets, and allocations are omitted.`
  ];
  return `${lines.join("\n")}\n`;
}

/** Organizer-private tertiary-fill evidence: remaining capacity and offer capacity in one document. Not a merchant export. */
export function tertiaryFillEvidenceToMarkdown(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const coverage = computeResidualCoverage(scenario);
  const tertiaryOffer = coverage.tertiary ? scenario.offers.find((offer) => offer.id === coverage.tertiary.offerId) : undefined;
  const lines = [
    `# Common Cart tertiary fill evidence (organizer private)`,
    ``,
    `This Markdown is organizer-private. Not a merchant export.`,
    ``,
    `- Remaining capacity: ${coverage.tertiary ? String(tertiaryOffer ? Math.max(0, tertiaryOffer.capacity - coverage.tertiary.fulfilledUnits) : 0) : "none"}.`,
    `- Offer capacity: ${coverage.tertiary ? String(tertiaryOffer ? tertiaryOffer.capacity : 0) : "none"}.`,
    ``,
    `Counts only. Labels, IDs, budgets, and allocations are omitted.`
  ];
  return `${lines.join("\n")}\n`;
}

/** Merchant-safe winning-offer evidence: merchant label, fulfillment mode, and remaining capacity. No buyer data. */
export function winningOfferEvidenceToMarkdown(rawScenario) {
  const coverage = computeResidualCoverage(rawScenario);
  const market = evaluateMarket(rawScenario);
  const merchant = coverage.primary?.merchant ?? "None unlocked";
  const mode = market.winner ? market.winner.offer.fulfillment : "None unlocked";
  const remaining = market.winner ? `${capacityBar(rawScenario, market.winner.offer.id).leftoverUnits} units` : "None unlocked";
  const lines = [
    `# Common Cart winning offer`,
    ``,
    `- Merchant: ${merchant}`,
    `- Fulfillment: ${mode}`,
    `- Remaining capacity: ${remaining}`,
    ``,
    `Merchant label only. Buyer identities, IDs, budgets, and allocations are omitted.`
  ];
  return `${lines.join("\n")}\n`;
}

/** Neutral buyer labels for sharing. Purchase limits are left out: they show the group's budget and priorities. */
export function redactBuyerLabels(rawScenario) {
  const scenario = validateScenario(rawScenario);
  return {
    title: scenario.title,
    currency: scenario.currency,
    buyers: scenario.buyers.map((buyer, index) => ({ ...buyer, label: `Buyer ${index + 1}` })),
    offers: scenario.offers.map((offer) => ({ ...offer, tiers: offer.tiers ? offer.tiers.map((tier) => ({ ...tier })) : offer.tiers }))
  };
}

export function validateScenario(candidate) {
  if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) {
    throw new ScenarioError("Scenario must be an object.");
  }
  rejectUnknownFields(candidate, SCENARIO_FIELDS, "Scenario");
  const title = requiredText(own(candidate, "title"), "Room name", 80);
  const currency = requiredText(own(candidate, "currency"), "Currency", 3);
  if (!/^[A-Za-z]{3}$/.test(currency)) throw new ScenarioError("Currency must be a three-letter ASCII code, such as AUD.");
  const buyers = own(candidate, "buyers");
  const offers = own(candidate, "offers");
  if (!Array.isArray(buyers) || buyers.length > MAX_BUYERS) {
    throw new ScenarioError(`Buyers must contain at most ${MAX_BUYERS} entries.`);
  }
  if (!Array.isArray(offers) || offers.length > MAX_OFFERS) {
    throw new ScenarioError(`Offers must contain at most ${MAX_OFFERS} entries.`);
  }
  const normalizedBuyers = buyers.map((entry, index) => validateBuyer(entry, index));
  const normalizedOffers = offers.map((entry, index) => validateOffer(entry, index));
  uniqueIds(normalizedBuyers, "buyer");
  uniqueIds(normalizedOffers, "offer");
  const planning = validatePlanning(own(candidate, "planning"), normalizedBuyers);
  return { title, currency: currency.toUpperCase(), buyers: normalizedBuyers, offers: normalizedOffers, ...(planning ? { planning } : {}) };
}

/** Optional purchase limits. A room with no active limit stores no planning field, so older rooms are unchanged. */
function validatePlanning(entry, buyers) {
  if (entry === undefined) return null;
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new ScenarioError("Purchase limits must be an object.");
  rejectUnknownFields(entry, PLANNING_FIELDS, "Purchase limits");
  const planning = {};
  const maxTotalCost = own(entry, "maxTotalCost");
  const minimumUnits = own(entry, "minimumUnits");
  const minimumBuyers = own(entry, "minimumBuyers");
  const maxOffers = own(entry, "maxOffers");
  const ids = own(entry, "requiredBuyerIds");
  if (maxTotalCost !== undefined) planning.maxTotalCost = finite(maxTotalCost, "Group budget", 0, 1_000_000_000_000);
  if (minimumUnits !== undefined) planning.minimumUnits = integer(minimumUnits, "Minimum units", 0, MAX_BUYERS * MAX_UNITS);
  if (minimumBuyers !== undefined) planning.minimumBuyers = integer(minimumBuyers, "Minimum buyers", 0, MAX_BUYERS);
  if (maxOffers !== undefined) planning.maxOffers = integer(maxOffers, "Maximum offers", 0, MAX_OFFERS);
  if (ids !== undefined) {
    if (!Array.isArray(ids) || new Set(ids).size !== ids.length || ids.some((id) => !buyers.some((buyer) => buyer.id === id))) {
      throw new ScenarioError("Must-include buyers must be distinct buyer ids from this room.");
    }
    if (ids.length) planning.requiredBuyerIds = [...ids].sort(compareText);
  }
  return Object.keys(planning).length ? planning : null;
}

function validateBuyer(entry, index) {
  const prefix = named("Buyer", index);
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new ScenarioError(`${prefix} must be an object.`);
  rejectUnknownFields(entry, BUYER_FIELDS, prefix);
  const allowedVariants = own(entry, "allowedVariants");
  if (!Array.isArray(allowedVariants) || allowedVariants.length < 1 || allowedVariants.length > 12) {
    throw new ScenarioError(`${prefix} accepted variants must contain 1 to 12 names.`);
  }
  // Rooms saved by the earlier standalone Common Cart call this maxLandedCost.
  // No order can cost more than 5,001,000,000, so a higher old cap never binds.
  const oldCap = own(entry, "maxLandedCost");
  if (oldCap !== undefined && own(entry, "maxOrderTotal") !== undefined) {
    throw new ScenarioError(`${prefix} must use maxOrderTotal or maxLandedCost, not both.`);
  }
  const maxOrderTotal = oldCap === undefined ? own(entry, "maxOrderTotal")
    : Math.min(finite(oldCap, `${prefix} maximum order total`, 0, 1_000_000_000_000), 5_001_000_000);
  return {
    id: requiredText(own(entry, "id"), `${prefix} id`, 24),
    label: requiredText(own(entry, "label"), `${prefix} private label`, 60),
    category: requiredText(own(entry, "category"), `${prefix} category`, 60),
    quantity: integer(own(entry, "quantity"), `${prefix} quantity`, 1, MAX_UNITS),
    maxUnitPrice: finite(own(entry, "maxUnitPrice"), `${prefix} max item price`, 0, 1_000_000),
    ...(maxOrderTotal === undefined ? {} : { maxOrderTotal: finite(maxOrderTotal, `${prefix} maximum order total`, 0, 5_001_000_000) }),
    latestDeliveryDays: integer(own(entry, "latestDeliveryDays"), `${prefix} delivery limit`, 0, 365),
    allowedVariants: [...new Set(allowedVariants.map((value, variantIndex) => requiredText(value, `${prefix} variant ${variantIndex + 1}`, 60)))]
  };
}

function validateOffer(entry, index) {
  const prefix = named("Offer", index);
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) throw new ScenarioError(`${prefix} must be an object.`);
  rejectUnknownFields(entry, OFFER_FIELDS, prefix);
  const normalized = {
    id: requiredText(own(entry, "id"), `${prefix} id`, 24),
    merchant: requiredText(own(entry, "merchant"), `${prefix} merchant`, 60),
    category: requiredText(own(entry, "category"), `${prefix} category`, 60),
    variant: requiredText(own(entry, "variant"), `${prefix} variant`, 60),
    unitPrice: finite(own(entry, "unitPrice"), `${prefix} unit price`, 0, 1_000_000),
    minimumUnits: integer(own(entry, "minimumUnits"), `${prefix} minimum`, 1, MAX_UNITS),
    deliveryDays: integer(own(entry, "deliveryDays"), `${prefix} delivery`, 0, 365),
    capacity: integer(own(entry, "capacity"), `${prefix} capacity`, 1, MAX_UNITS),
    shippingPerBuyer: finite(own(entry, "shippingPerBuyer"), `${prefix} shipping`, 0, 1_000_000)
  };
  const fulfillmentValue = own(entry, "fulfillment");
  if (fulfillmentValue === undefined) {
    normalized.fulfillment = "shipping";
  } else {
    const fulfillment = requiredText(fulfillmentValue, `${prefix} fulfillment`, 16);
    if (fulfillment !== "shipping" && fulfillment !== "pickup") {
      throw new ScenarioError(`${prefix} fulfillment must be shipping or pickup.`);
    }
    normalized.fulfillment = fulfillment;
  }
  const tiers = own(entry, "tiers");
  if (tiers !== undefined) {
    if (!Array.isArray(tiers) || tiers.length > MAX_TIERS) {
      throw new ScenarioError(`${prefix} price tiers must contain at most ${MAX_TIERS} entries.`);
    }
    let previousMinimum = normalized.minimumUnits;
    let previousPrice = normalized.unitPrice;
    normalized.tiers = tiers.map((tier, tierIndex) => {
      const path = `${prefix} tier ${tierIndex + 1}`;
      if (!tier || typeof tier !== "object" || Array.isArray(tier)) throw new ScenarioError(`${path} must be an object.`);
      rejectUnknownFields(tier, TIER_FIELDS, path);
      const minimumUnits = integer(own(tier, "minimumUnits"), `${path} minimum units`, 1, normalized.capacity);
      const unitPrice = finite(own(tier, "unitPrice"), `${path} unit price`, 0, 1_000_000);
      if (minimumUnits <= previousMinimum) throw new ScenarioError(`${path} minimum units must increase above the previous minimum.`);
      if (unitPrice >= previousPrice) throw new ScenarioError(`${path} unit price must decrease below the previous price.`);
      previousMinimum = minimumUnits;
      previousPrice = unitPrice;
      return { minimumUnits, unitPrice };
    });
  }
  return normalized;
}

function named(kind, index) {
  return `${kind} ${index + 1}`;
}

function own(entry, key) {
  return Object.hasOwn(entry, key) ? entry[key] : undefined;
}

function rejectUnknownFields(entry, allowed, path) {
  const allowedFields = new Set(allowed);
  for (const key of Object.keys(entry)) {
    if (!allowedFields.has(key)) {
      throw new ScenarioError(`${path} has unexpected field: ${key}.`);
    }
  }
}

function requiredText(value, path, maxLength) {
  if (typeof value !== "string") {
    throw new ScenarioError(`${path} must be 1 to ${maxLength} characters.`);
  }
  const trimmed = value.trim();
  if (trimmed.length === 0) throw new ScenarioError(`${path} cannot be empty.`);
  if (trimmed.length > maxLength) throw new ScenarioError(`${path} must be 1 to ${maxLength} characters.`);
  return trimmed;
}

function finite(value, path, minimum, maximum) {
  if (typeof value === "string") {
    let trimmed = value.trim();
    if (trimmed === "") throw new ScenarioError(`${path} cannot be empty.`);
    if (trimmed.startsWith("+")) trimmed = trimmed.slice(1);
    if (trimmed === "") throw new ScenarioError(`${path} cannot be empty.`);
    // Spreadsheet cells use a grouping mark every three digits: 1,000 or 1 000.
    // Number() rejects those, so a quoted quantity imported as "not a number".
    if (/^-?\d{1,3}(?:[, \u00A0\u202F]\d{3})+(?:\.\d+)?$/u.test(trimmed)) {
      trimmed = trimmed.replace(/[, \u00A0\u202F]/gu, "");
    }
    if (/^0[box]/i.test(trimmed) || /[eE+]/.test(trimmed)) {
      throw new ScenarioError(`${path} must be a number.`);
    }
    value = Number(trimmed);
  } else if (typeof value !== "number") {
    throw new ScenarioError(`${path} must be a number.`);
  }
  if (!Number.isFinite(value)) throw new ScenarioError(`${path} must be a number.`);
  if (value < minimum || value > maximum) {
    throw new ScenarioError(`${path} must be between ${minimum} and ${maximum}.`);
  }
  return value;
}

function integer(value, path, minimum, maximum) {
  const number = finite(value, path, minimum, maximum);
  if (!Number.isInteger(number)) throw new ScenarioError(`${path} must be an integer.`);
  return number;
}

function uniqueIds(entries, label) {
  const ids = new Set();
  for (const entry of entries) {
    if (ids.has(entry.id)) throw new ScenarioError(`Duplicate ${label} id: ${entry.id}`);
    ids.add(entry.id);
  }
}

export function evaluateOffer(rawScenario, rawOffer) {
  const scenario = validateScenario(rawScenario);
  const offerEntry = typeof rawOffer === "string"
    ? scenario.offers.find(({ id }) => id === rawOffer)
    : validateOffer(rawOffer, 0);
  if (!offerEntry) throw new ScenarioError("Offer was not found.");
  const chargedShippingCost = chargedShipping(offerEntry);

  const bands = [{ minimumUnits: offerEntry.minimumUnits, unitPrice: offerEntry.unitPrice }, ...(offerEntry.tiers ?? [])];
  const candidates = bands.map((band, index) => {
    const maximumUnits = Math.min(offerEntry.capacity, (bands[index + 1]?.minimumUnits ?? offerEntry.capacity + 1) - 1);
    const compatibility = scenario.buyers.map((entry) => ({
      buyer: entry,
      reasons: incompatibilityReasons(entry, { ...offerEntry, unitPrice: band.unitPrice, shippingPerBuyer: chargedShippingCost })
    }));
    const compatible = compatibility.filter(({ reasons }) => reasons.length === 0).map(({ buyer }) => buyer);
    const selected = selectWholeBuyers(compatible, maximumUnits);
    const allocatedUnits = selected.reduce((sum, entry) => sum + entry.quantity, 0);
    return { ...band, index, maximumUnits, compatibility, compatible, selected, allocatedUnits, qualifies: allocatedUnits >= band.minimumUnits };
  });
  const feasible = candidates.filter(({ qualifies }) => qualifies);
  const active = feasible.sort((left, right) => right.allocatedUnits - left.allocatedUnits)[0] ?? candidates[0];
  const { compatibility, compatible, selected, unitPrice: evaluatedUnitPrice } = active;
  const compatibleUnits = compatible.reduce((sum, entry) => sum + entry.quantity, 0);
  const fulfilledUnits = selected.reduce((sum, entry) => sum + entry.quantity, 0);
  const qualifies = active.qualifies;
  const deliveredBuyers = qualifies ? selected.length : 0;
  const units = qualifies ? fulfilledUnits : 0;
  const totalCost = qualifies ? (units * evaluatedUnitPrice) + (deliveredBuyers * chargedShippingCost) : 0;
  const reservationValue = qualifies
    ? selected.reduce((sum, entry) => sum + (entry.maxUnitPrice * entry.quantity), 0)
    : 0;
  const savings = Math.max(0, reservationValue - totalCost);
  const totalRequestedUnits = scenario.buyers.reduce((sum, entry) => sum + entry.quantity, 0);
  const selectedIds = new Set(selected.map(({ id }) => id));
  const allocations = qualifies ? selected.map((entry) => {
    const itemsCost = entry.quantity * evaluatedUnitPrice;
    const totalCost = itemsCost + chargedShippingCost;
    const ceilingTotal = entry.quantity * entry.maxUnitPrice;
    return {
      buyerId: entry.id, quantity: entry.quantity, unitPrice: evaluatedUnitPrice,
      itemsCost, shippingCost: chargedShippingCost, totalCost,
      landedUnitCost: totalCost / entry.quantity,
      ceilingTotal, headroom: ceilingTotal - totalCost,
      exceedsCeilingAfterShipping: totalCost > ceilingTotal
    };
  }) : [];
  const buyerOutcomes = compatibility.map(({ buyer, reasons }) => {
    if (reasons.length > 0) return { buyerId: buyer.id, status: "incompatible", reasons };
    if (!selectedIds.has(buyer.id)) return { buyerId: buyer.id, status: "capacity", reasons: ["capacity"] };
    return qualifies
      ? { buyerId: buyer.id, status: "included", reasons: [] }
      : { buyerId: buyer.id, status: "minimum", reasons: ["minimum"] };
  });

  return {
    offer: offerEntry,
    compatibleBuyerCount: compatible.length,
    compatibleUnits,
    selectedBuyerIds: qualifies ? selected.map(({ id }) => id) : [],
    buyerOutcomes,
    allocations,
    activeTierIndex: qualifies ? active.index : null,
    effectiveUnitPrice: qualifies ? evaluatedUnitPrice : null,
    basePriceDiscount: qualifies ? units * (offerEntry.unitPrice - evaluatedUnitPrice) : 0,
    tierProgress: candidates.map((candidate) => ({
      index: candidate.index,
      minimumUnits: candidate.minimumUnits,
      maximumUnits: candidate.maximumUnits,
      unitPrice: candidate.unitPrice,
      compatibleUnits: candidate.compatible.reduce((sum, entry) => sum + entry.quantity, 0),
      allocatedUnits: candidate.allocatedUnits,
      unitsShort: Math.max(0, candidate.minimumUnits - candidate.allocatedUnits),
      qualifies: candidate.qualifies,
      selected: qualifies && candidate.index === active.index
    })),
    deliveredBuyers,
    fulfilledUnits: units,
    qualifies,
    unitsShort: Math.max(0, offerEntry.minimumUnits - fulfilledUnits),
    totalCost,
    reservationValue,
    savings,
    averageLandedUnitCost: units > 0 ? totalCost / units : null,
    fulfillmentRate: totalRequestedUnits > 0 ? units / totalRequestedUnits : 0
  };
}

function chargedShipping(offer) {
  return offer.fulfillment === "pickup" ? 0 : offer.shippingPerBuyer;
}

function incompatibilityReasons(buyer, offer) {
  const reasons = [];
  if (normalizeText(buyer.category) !== normalizeText(offer.category)) reasons.push("category");
  if (!buyer.allowedVariants.some((variant) => normalizeText(variant) === normalizeText(offer.variant))) reasons.push("variant");
  if (offer.unitPrice > buyer.maxUnitPrice) reasons.push("price");
  if (buyer.maxOrderTotal !== undefined && (offer.unitPrice * buyer.quantity + offer.shippingPerBuyer - buyer.maxOrderTotal) > Number.EPSILON * Math.max(1, offer.unitPrice * buyer.quantity + offer.shippingPerBuyer, buyer.maxOrderTotal) * 4) reasons.push("budget");
  if (offer.deliveryDays > buyer.latestDeliveryDays) reasons.push("delivery");
  return reasons;
}

function selectWholeBuyers(compatible, capacity) {
  const ordered = [...compatible].sort((left, right) => compareText(left.id, right.id));
  const states = new Map([[0, null]]);
  for (const entry of ordered) {
    const previousStates = [...states.entries()];
    for (const [units, parent] of previousStates) {
      const nextUnits = units + entry.quantity;
      if (nextUnits <= capacity && !states.has(nextUnits)) {
        states.set(nextUnits, { parent, entry });
      }
    }
  }
  const bestUnits = Math.max(...states.keys());
  const selected = [];
  let node = states.get(bestUnits);
  while (node) {
    selected.push(node.entry);
    node = node.parent;
  }
  return selected.reverse();
}

function normalizeText(value) {
  return value.trim().toLowerCase().normalize("NFC");
}

function compareText(left, right) {
  return left < right ? -1 : left > right ? 1 : 0;
}

export function evaluateMarket(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const results = scenario.offers.map((entry) => evaluateOffer(scenario, entry));
  const ranked = [...results].sort(compareResults);
  const winner = ranked.find(({ qualifies }) => qualifies) ?? null;
  const totalRequestedUnits = scenario.buyers.reduce((sum, entry) => sum + entry.quantity, 0);
  return {
    scenario,
    results,
    ranked,
    winner,
    totalRequestedUnits,
    buyerCount: scenario.buyers.length,
    categoryCount: new Set(scenario.buyers.map(({ category }) => normalizeText(category))).size
  };
}

const RESIDUAL_PLANNING_NOTE = "Planning aid only. Residual fill is not a dual checkout, split invoice, or second purchase. Each offer is still a separate whole-order match on leftover buyers.";

function coverageOfferSummary(result) {
  return {
    offerId: result.offer.id,
    merchant: result.offer.merchant,
    category: result.offer.category,
    variant: result.offer.variant,
    fulfilledUnits: result.fulfilledUnits,
    deliveredBuyers: result.deliveredBuyers,
    totalCost: result.totalCost
  };
}

function residualMatch(title, currency, leftoverBuyers, leftoverOffers) {
  if (leftoverBuyers.length === 0 || leftoverOffers.length === 0) {
    return { summary: null, remaining: leftoverBuyers };
  }
  const residual = evaluateMarket({ title, currency, buyers: leftoverBuyers, offers: leftoverOffers });
  if (!residual.winner) return { summary: null, remaining: leftoverBuyers };
  const summary = coverageOfferSummary(residual.winner);
  summary.selectedBuyerIds = residual.winner.selectedBuyerIds;
  const taken = new Set(residual.winner.selectedBuyerIds);
  return {
    summary,
    remaining: leftoverBuyers.filter((buyer) => !taken.has(buyer.id))
  };
}

/**
 * After the winning offer is chosen, leftover whole-buyer demand may be filled
 * by the next-best other offer, then a third distinct offer, using the same exact
 * allocator. A buyer's quantity is never split across offers.
 */
export function computeResidualCoverage(rawScenario) {
  const market = evaluateMarket(rawScenario);
  const base = { planningAid: true, note: RESIDUAL_PLANNING_NOTE };
  if (!market.winner) {
    return {
      ...base,
      primary: null,
      secondary: null,
      tertiary: null,
      leftoverBuyerCount: market.buyerCount,
      leftoverUnits: market.totalRequestedUnits,
      leftoverBuyerIds: market.scenario.buyers.map(({ id }) => id),
      unfilledBuyerCount: market.buyerCount,
      unfilledUnits: market.totalRequestedUnits
    };
  }
  const taken = new Set(market.winner.selectedBuyerIds);
  const leftoverBuyers = market.scenario.buyers.filter((buyer) => !taken.has(buyer.id));
  const leftoverUnits = leftoverBuyers.reduce((sum, buyer) => sum + buyer.quantity, 0);
  const leftoverBuyerIds = leftoverBuyers.map(({ id }) => id);
  const leftoverOffers = market.scenario.offers.filter((offer) => offer.id !== market.winner.offer.id);
  const primary = coverageOfferSummary(market.winner);
  const secondaryMatch = residualMatch(market.scenario.title, market.scenario.currency, leftoverBuyers, leftoverOffers);
  const usedOfferIds = new Set([market.winner.offer.id]);
  if (secondaryMatch.summary) usedOfferIds.add(secondaryMatch.summary.offerId);
  const tertiaryOffers = market.scenario.offers.filter((offer) => !usedOfferIds.has(offer.id));
  const tertiaryMatch = secondaryMatch.summary
    ? residualMatch(market.scenario.title, market.scenario.currency, secondaryMatch.remaining, tertiaryOffers)
    : { summary: null, remaining: leftoverBuyers };
  const unfilledBuyers = tertiaryMatch.remaining;
  return {
    ...base,
    primary,
    secondary: secondaryMatch.summary,
    tertiary: tertiaryMatch.summary,
    leftoverBuyerCount: leftoverBuyers.length,
    leftoverUnits,
    leftoverBuyerIds,
    unfilledBuyerCount: unfilledBuyers.length,
    unfilledUnits: unfilledBuyers.reduce((sum, buyer) => sum + buyer.quantity, 0)
  };
}

/**
 * Base-band compatibility of every buyer with one offer: category, variant,
 * ceiling price, landed-order budget, and delivery deadline. Buyers excluded
 * at the base price may still qualify when a cheaper quantity tier is reached.
 */
export function offerBuyerCompatibility(rawScenario, rawOffer) {
  const scenario = validateScenario(rawScenario);
  const offerEntry = typeof rawOffer === "string"
    ? scenario.offers.find(({ id }) => id === rawOffer)
    : validateOffer(rawOffer, 0);
  if (!offerEntry) throw new ScenarioError("Offer was not found.");
  const shipping = chargedShipping(offerEntry);
  return scenario.buyers.map((buyer) => ({
    buyerId: buyer.id,
    reasons: incompatibilityReasons(buyer, { ...offerEntry, unitPrice: offerEntry.unitPrice, shippingPerBuyer: shipping }),
  }));
}

export const MAX_PLAN_NODES = 250000;

/**
 * Bounded exact multi-merchant plan. Each buyer order stays whole and goes to
 * at most one merchant; every used merchant meets its minimum order, respects
 * capacity, and reprices from its actual assigned units, with shipping and
 * totals recomputed per assignment.
 *
 * Objective, stated before the search: maximum fulfilled units, then minimum
 * landed cost, then fewest merchants, then the lexicographically smallest
 * assignment. This does not maximize every possible fairness objective.
 * Branch and bound explores buyers in id order with a node budget; rooms above
 * the bound return status too_large with the best plan found, never a claimed
 * optimum. Duplicate allocation is impossible by construction: each buyer is
 * assigned once.
 */
export function planMultiMerchant(rawScenario, options = {}) {
  const scenario = validateScenario(rawScenario);
  if (options !== undefined && (typeof options !== "object" || options === null || Array.isArray(options))) {
    throw new ScenarioError("Plan options must be an object.");
  }
  // Rooms with purchase limits go to the planner that enforces them. Rooms
  // without keep this search exactly: saved review packets replay its counts.
  if (scenario.planning) return planPurchases(scenario, options);
  const nodeBudget = options.nodeBudget ?? MAX_PLAN_NODES;
  if (!Number.isInteger(nodeBudget) || nodeBudget < 1 || nodeBudget > MAX_PLAN_NODES) {
    throw new ScenarioError(`Plan node budget must be a whole number from 1 through ${MAX_PLAN_NODES}.`);
  }
  const buyers = [...scenario.buyers].sort((left, right) => compareText(left.id, right.id));
  const offers = [...scenario.offers].sort((left, right) => compareText(left.id, right.id));
  const buyerById = new Map(buyers.map((buyer) => [buyer.id, buyer]));
  const compatibility = new Map();
  for (const offer of offers) {
    // Cheapest-band eligibility is only a candidate bound; each final cohort
    // must afford the tier reached by its actual assigned units.
    const cheapest = { ...offer, unitPrice: offer.tiers?.at(-1)?.unitPrice ?? offer.unitPrice, shippingPerBuyer: chargedShipping(offer) };
    for (const buyer of buyers) {
      const reasons = incompatibilityReasons(buyer, cheapest);
      if (!compatibility.has(buyer.id)) compatibility.set(buyer.id, []);
      compatibility.get(buyer.id).push({ offer, reasons });
    }
  }
  const remainingUnits = [];
  let suffix = 0;
  for (let index = buyers.length - 1; index >= 0; index -= 1) {
    suffix += buyers[index].quantity;
    remainingUnits[index] = suffix;
  }
  const assigned = new Array(offers.length).fill(0);
  const choice = new Array(buyers.length).fill(-1);
  let best = null;
  let nodes = 0;
  let exhausted = false;

  const leafScore = () => {
    const released = new Set(choice);
    const perOffer = offers.map(() => ({ units: 0, buyers: [] }));
    buyers.forEach((buyer, index) => {
      if (choice[index] >= 0) {
        perOffer[choice[index]].units += buyer.quantity;
        perOffer[choice[index]].buyers.push(buyer.id);
      }
    });
    const active = [];
    let fulfilled = 0;
    let cost = 0;
    perOffer.forEach((entry, offerIndex) => {
      if (entry.units === 0) return;
      const offer = offers[offerIndex];
      if (entry.units < offer.minimumUnits) return;
      const price = tierPriceForUnits(offer, entry.units);
      const shipping = chargedShipping(offer);
      const pricedOffer = { ...offer, unitPrice: price, shippingPerBuyer: shipping };
      if (entry.buyers.some(id => incompatibilityReasons(buyerById.get(id), pricedOffer).length > 0)) return;
      const items = entry.units * price;
      const delivery = entry.buyers.length * shipping;
      fulfilled += entry.units;
      cost += items + delivery;
      active.push({
        offerId: offer.id, merchant: offer.merchant, buyerIds: [...entry.buyers].sort(compareText),
        units: entry.units, unitPrice: price, shippingPerBuyer: shipping,
        itemsCost: items, shippingCost: delivery, totalCost: items + delivery,
      });
    });
    active.sort((left, right) => compareText(left.offerId, right.offerId));
    return { fulfilled, cost, active };
  };
  const signature = (active) => JSON.stringify(active.map((entry) => [entry.offerId, entry.buyerIds]));
  const better = (candidate) => {
    if (!best) return true;
    if (candidate.fulfilled !== best.fulfilled) return candidate.fulfilled > best.fulfilled;
    if (candidate.cost !== best.cost) return candidate.cost < best.cost;
    if (candidate.active.length !== best.active.length) return candidate.active.length < best.active.length;
    return signature(candidate.active) < signature(best.active);
  };

  const visit = (index, fulfilledUnits, landedCost) => {
    if (exhausted) return;
    nodes += 1;
    if (nodes > nodeBudget) { exhausted = true; return; }
    if (index === buyers.length) {
      const candidate = leafScore();
      if (better(candidate)) best = candidate;
      return;
    }
    // Sound upper bound ignoring capacity and minimums: remaining units can add at most their total.
    if (best && fulfilledUnits + remainingUnits[index] < best.fulfilled) return;
    // Equal-cost plans can still improve merchant count or deterministic order.
    if (best && fulfilledUnits + remainingUnits[index] === best.fulfilled && landedCost > best.cost) return;
    const buyer = buyers[index];
    const options = (compatibility.get(buyer.id) ?? [])
      .filter(({ reasons }) => reasons.length === 0)
      .map(({ offer }) => offers.findIndex((entry) => entry.id === offer.id));
    for (const offerIndex of options) {
      if (assigned[offerIndex] + buyer.quantity > offers[offerIndex].capacity) continue;
      assigned[offerIndex] += buyer.quantity;
      choice[index] = offerIndex;
      visit(index + 1, fulfilledUnits + buyer.quantity, landedCost);
      assigned[offerIndex] -= buyer.quantity;
      choice[index] = -1;
      if (exhausted) return;
    }
    choice[index] = -1;
    visit(index + 1, fulfilledUnits, landedCost);
  };
  visit(0, 0, 0);

  const active = best?.active ?? [];
  const servedIds = new Set(active.flatMap((entry) => entry.buyerIds));
  const unserved = buyers.filter((buyer) => !servedIds.has(buyer.id)).map((buyer) => {
    const entries = compatibility.get(buyer.id) ?? [];
    const compatibleOfferIds = entries.filter(({ reasons }) => reasons.length === 0).map(({ offer }) => offer.id);
    return {
      buyerId: buyer.id, quantity: buyer.quantity, compatibleOfferIds,
      note: compatibleOfferIds.length === 0
        ? 'No compatible offer: ' + entries.map(({ offer, reasons }) => `${offer.id} (${reasons.join(', ') || 'unknown'})`).join('; ')
        : 'Compatible offers exist; capacity or minimum orders (including affordable tier thresholds) prevented assignment.',
    };
  });
  const fulfilledUnits = active.reduce((sum, entry) => sum + entry.units, 0);
  const totalCost = active.reduce((sum, entry) => sum + entry.totalCost, 0);
  return {
    status: exhausted ? 'too_large' : 'optimal',
    optimal: !exhausted,
    objective: 'Maximum fulfilled units, then minimum landed cost, then fewest merchants, then deterministic assignment order. Not a fairness optimum.',
    evaluatedNodes: nodes,
    nodeBudget,
    assignments: active,
    unserved,
    fulfilledUnits,
    unservedUnits: unserved.reduce((sum, entry) => sum + entry.quantity, 0),
    totalCost,
    merchantCount: active.length,
  };
}

const MAX_PLAN_OFFER_STATES = 1_200_000;
const PLAN_BEAM_WIDTH = 400;

/**
 * Purchase plan under the room's own limits (`scenario.planning`): pooled
 * landed budget, minimum units, minimum buyers served, maximum offers used and
 * buyers who must be included. Same objective and whole-order rules as
 * planMultiMerchant.
 *
 * Buyers are placed in id order. Two partial plans that put the same units in
 * every offer have the same future, so only the ones no other partial plan
 * beats are kept. That merging, rather than listing every assignment, is what
 * lets larger rooms finish. The search first looks only for plans that serve
 * every unit that could be served, then widens in steps, so a room that can be
 * filled is settled quickly.
 *
 * status is `optimal` (proven), `infeasible` (proven, with advice) or
 * `too_large` (node budget reached; any plan shown meets every limit but is
 * not proven best).
 */
export function planPurchases(rawScenario, options = {}) {
  const scenario = validateScenario(rawScenario);
  if (!options || typeof options !== "object" || Array.isArray(options)) throw new ScenarioError("Plan options must be an object.");
  // Each partial plan costs time in proportion to the offers it tracks.
  const nodeBudget = options.nodeBudget ?? Math.min(MAX_PLAN_NODES, Math.floor(MAX_PLAN_OFFER_STATES / Math.max(1, scenario.offers.length)));
  if (!Number.isInteger(nodeBudget) || nodeBudget < 1 || nodeBudget > MAX_PLAN_NODES) {
    throw new ScenarioError(`Plan node budget must be a whole number from 1 through ${MAX_PLAN_NODES}.`);
  }
  const limits = scenario.planning ?? {};
  const room = planRoom(scenario);
  const meter = { used: 0, max: nodeBudget };
  const main = searchMostUnits(room, limits, meter);
  let best = main.best;
  if (!main.complete && !best) best = searchPlans(room, limits, { target: limits.minimumUnits ?? 0, beam: PLAN_BEAM_WIDTH, meter: { used: 0, max: Infinity } }).best;
  const status = main.complete ? (best ? "optimal" : "infeasible") : "too_large";
  // Advice gets its own allowance so a long search cannot silence it.
  const advice = status === "too_large" || !scenario.planning ? null
    : planAdvice(room, limits, best, { used: 0, max: nodeBudget });
  const assignments = best?.assignments ?? [];
  const served = new Set(assignments.flatMap((entry) => entry.buyerIds));
  const unserved = room.buyers.filter((buyer) => !served.has(buyer.id)).map((buyer) => ({
    buyerId: buyer.id, quantity: buyer.quantity, ...unservedReason(buyer, room, status, scenario.planning),
  }));
  return {
    status,
    optimal: status === "optimal",
    objective: "Maximum fulfilled units, then minimum landed cost, then fewest offers, then deterministic assignment order. Not a fairness optimum.",
    evaluatedNodes: meter.used,
    nodeBudget,
    limits: scenario.planning ?? null,
    advice,
    assignments,
    unserved,
    fulfilledUnits: best?.units ?? 0,
    unservedUnits: unserved.reduce((sum, entry) => sum + entry.quantity, 0),
    totalCost: best?.cost ?? 0,
    merchantCount: assignments.length,
  };
}

function unservedReason(buyer, room, status, limited) {
  const entries = room.offers.map((offer) => ({ offer, reasons: incompatibilityReasons(buyer, cheapestBand(offer)) }));
  const compatibleOfferIds = entries.filter(({ reasons }) => reasons.length === 0).map(({ offer }) => offer.id);
  if (!compatibleOfferIds.length) {
    return { compatibleOfferIds, note: "No compatible offer: " + entries.map(({ offer, reasons }) => `${offer.id} (${reasons.join(", ")})`).join("; ") };
  }
  if (status === "infeasible") return { compatibleOfferIds, note: "Compatible offers exist, but no plan meets every purchase limit." };
  return { compatibleOfferIds, note: limited
    ? "Compatible offers exist; capacity, minimum orders or the purchase limits prevented assignment."
    : "Compatible offers exist; capacity or minimum orders (including affordable tier thresholds) prevented assignment." };
}

function cheapestBand(offer) {
  return { ...offer, unitPrice: offer.tiers?.at(-1)?.unitPrice ?? offer.unitPrice, shippingPerBuyer: chargedShipping(offer) };
}

/** Everything the search needs that does not depend on the limits. */
function planRoom(scenario) {
  const buyers = [...scenario.buyers].sort((left, right) => compareText(left.id, right.id));
  const offers = [...scenario.offers].sort((left, right) => compareText(left.id, right.id));
  const shipping = offers.map(chargedShipping);
  // A buyer who can only afford a discount needs that whole offer to reach the
  // discount's quantity. Prices fall as quantity rises, so one threshold per
  // buyer and offer is enough.
  const choices = buyers.map((buyer) => offers.flatMap((offer, index) => {
    const bands = [{ minimumUnits: offer.minimumUnits, unitPrice: offer.unitPrice }, ...(offer.tiers ?? [])];
    const band = bands.find(({ unitPrice }) => incompatibilityReasons(buyer, { ...offer, unitPrice, shippingPerBuyer: shipping[index] }).length === 0);
    return band && band.minimumUnits <= offer.capacity && buyer.quantity <= offer.capacity ? [{ index, need: band.minimumUnits }] : [];
  }));
  return { buyers, offers, shipping, choices };
}

/** Widens from "serve everything" until a plan is found or every plan has been covered. */
function searchMostUnits(room, limits, meter, floor = limits.minimumUnits ?? 0) {
  const demand = room.offers.map(() => 0);
  let any = 0;
  room.choices.forEach((options, index) => {
    if (options.length) any += room.buyers[index].quantity;
    for (const option of options) demand[option.index] += room.buyers[index].quantity;
  });
  const ceiling = Math.min(any, room.offers.reduce((sum, offer, index) => sum + Math.min(offer.capacity, demand[index]), 0));
  if (ceiling < floor) return { best: null, complete: true };
  for (let slack = 0, step = Math.max(1, Math.ceil(ceiling / 16)); ; slack = slack ? slack * 2 : step) {
    const target = Math.max(floor, ceiling - slack);
    const result = searchPlans(room, limits, { target, meter });
    if (!result.complete || result.best || target === floor) return result;
  }
}

const byUnits = (left, right) => right.units - left.units || left.cost - right.cost;
const byCost = (left, right) => left.cost - right.cost || right.units - left.units;

/**
 * One pass over the buyers. `target` drops partial plans that can no longer
 * reach that many units. `beam` keeps only the most promising partial plans,
 * which gives up the proof. `missing` allows required buyers to be left out
 * and looks for the smallest such group.
 */
function searchPlans(room, limits, { target = 0, objective = byUnits, beam = 0, missing = false, meter }) {
  const { buyers, offers, shipping, choices } = room;
  const count = offers.length;
  const required = new Set(limits.requiredBuyerIds ?? []);
  const budget = limits.maxTotalCost ?? Infinity;
  const maxOffers = limits.maxOffers ?? Infinity;
  const minimumBuyers = limits.minimumBuyers ?? 0;
  const lowestPrice = offers.map((offer) => offer.tiers?.at(-1)?.unitPrice ?? offer.unitPrice);
  const countBuyers = limits.minimumBuyers !== undefined || objective === byBuyers;
  // What the buyers still to come could add, per offer and in total.
  const potential = Array.from({ length: buyers.length + 1 }, () => new Array(count).fill(0));
  const anyUnits = new Array(buyers.length + 1).fill(0);
  const anyBuyers = new Array(buyers.length + 1).fill(0);
  for (let index = buyers.length - 1; index >= 0; index -= 1) {
    potential[index] = [...potential[index + 1]];
    for (const option of choices[index]) potential[index][option.index] += buyers[index].quantity;
    anyUnits[index] = anyUnits[index + 1] + (choices[index].length ? buyers[index].quantity : 0);
    anyBuyers[index] = anyBuyers[index + 1] + (choices[index].length ? 1 : 0);
  }

  const viable = (state, next) => {
    let room_ = 0;
    let used = 0;
    let floorCost = state.shipping;
    for (let index = 0; index < count; index += 1) {
      const units = state.units[index];
      const more = potential[next][index];
      if (units) {
        used += 1;
        if (units + more < state.need[index]) return false;
        floorCost += units * lowestPrice[index];
      }
      room_ += Math.min(offers[index].capacity - units, more);
    }
    return used <= maxOffers && withinTotal(floorCost, budget)
      && state.total + Math.min(anyUnits[next], room_) >= target
      && state.served + anyBuyers[next] >= minimumBuyers;
  };

  let layer = [{ units: new Array(count).fill(0), need: new Array(count).fill(0), members: new Array(count).fill(0),
    total: 0, served: 0, shipping: 0, left: 0, leftCount: 0 }];
  for (let index = 0; index < buyers.length; index += 1) {
    const buyer = buyers[index];
    const bit = 2 ** (buyers.length - 1 - index);
    const merged = new Map();
    const keep = (state) => {
      if (!viable(state, index + 1)) return true;
      let key = "";
      for (let offer = 0; offer < count; offer += 1) key += String.fromCharCode(state.units[offer], state.need[offer]);
      const rivals = merged.get(key);
      if (!rivals) merged.set(key, [state]);
      else {
        if (rivals.some((rival) => beats(rival, state, countBuyers))) return true;
        merged.set(key, [...rivals.filter((rival) => !beats(state, rival, countBuyers)), state]);
      }
      meter.used += 1;
      return meter.used <= meter.max;
    };
    for (const state of layer) {
      for (const { index: offer, need } of choices[index]) {
        const units = state.units[offer] + buyer.quantity;
        if (units > offers[offer].capacity) continue;
        const next = { ...state, units: [...state.units], need: [...state.need], members: [...state.members],
          total: state.total + buyer.quantity, served: state.served + 1, shipping: state.shipping + shipping[offer] };
        next.units[offer] = units;
        // Once the offer holds enough units the threshold no longer matters.
        next.need[offer] = units >= Math.max(need, state.need[offer]) ? 0 : Math.max(need, state.need[offer]);
        next.members[offer] += bit;
        if (!keep(next)) return { best: null, complete: false };
      }
      const mustServe = required.has(buyer.id);
      if (mustServe && !missing) continue;
      if (!keep(mustServe ? { ...state, left: state.left + bit, leftCount: state.leftCount + 1 } : state)) return { best: null, complete: false };
    }
    layer = [...merged.values()].flat();
    if (beam && layer.length > beam) {
      const reach = (state) => state.total + Math.min(anyUnits[index + 1], state.units.reduce((sum, units, offer) =>
        sum + Math.min(offers[offer].capacity - units, potential[index + 1][offer]), 0));
      layer = layer.map((state) => ({ state, reach: reach(state), spend: state.units.reduce((sum, units, offer) => sum + units * lowestPrice[offer], state.shipping) }))
        .sort((left, right) => right.reach - left.reach || left.spend - right.spend).slice(0, beam).map(({ state }) => state);
    }
  }

  let best = null;
  for (const state of layer) {
    if (state.served < minimumBuyers || state.total < target) continue;
    const candidate = finishPlan(state, room);
    if (!withinTotal(candidate.cost, budget)) continue;
    const order = best ? (objective(candidate, best) || candidate.assignments.length - best.assignments.length
      || compareText(planSignature(candidate), planSignature(best))) : -1;
    if (order < 0) best = candidate;
  }
  return { best, complete: !beam };
}

function byBuyers(left, right) {
  return right.served - left.served || byUnits(left, right);
}

function byOffers(left, right) {
  return left.assignments.length - right.assignments.length || byUnits(left, right);
}

/** Smallest group first, then the group whose ids sort first. */
function byLeftOut(left, right) {
  return left.leftCount - right.leftCount || right.left - left.left || byUnits(left, right);
}

/**
 * True when the first partial plan is at least as good for every completion.
 * Both hold the same units in every offer. Membership is stored with the first
 * buyer in the highest bit, so a larger number is the earlier assignment.
 */
function beats(first, second, countBuyers) {
  if (countBuyers && first.served < second.served) return false;
  if (first.leftCount !== second.leftCount) { if (first.leftCount > second.leftCount) return false; }
  else if (first.left !== second.left && first.left < second.left) return false;
  if (first.shipping !== second.shipping) return first.shipping < second.shipping;
  for (let index = 0; index < first.members.length; index += 1) {
    if (first.members[index] !== second.members[index]) return first.members[index] > second.members[index];
  }
  return true;
}

function finishPlan(state, { buyers, offers, shipping }) {
  const assignments = offers.flatMap((offer, index) => {
    const units = state.units[index];
    if (!units) return [];
    const buyerIds = buyers.filter((_buyer, position) => Math.floor(state.members[index] / 2 ** (buyers.length - 1 - position)) % 2).map(({ id }) => id);
    const unitPrice = tierPriceForUnits(offer, units);
    const itemsCost = units * unitPrice;
    const shippingCost = buyerIds.length * shipping[index];
    return [{ offerId: offer.id, merchant: offer.merchant, buyerIds, units, unitPrice, shippingPerBuyer: shipping[index], itemsCost, shippingCost, totalCost: itemsCost + shippingCost }];
  });
  return { assignments, units: state.total, served: state.served, left: state.left, leftCount: state.leftCount,
    cost: assignments.reduce((sum, entry) => sum + entry.totalCost, 0) };
}

function planSignature(plan) {
  return JSON.stringify(plan.assignments.map((entry) => [entry.offerId, entry.buyerIds]));
}

function withinTotal(amount, maximum) {
  return amount <= maximum || amount - maximum <= 16 * Number.EPSILON * Math.max(Math.abs(amount), Math.abs(maximum));
}

/**
 * What a single changed limit would do, with every other limit kept. A value
 * is a proven answer, null means that change alone cannot help, and a name
 * listed in `unchecked` was not settled within the node budget.
 */
function planAdvice(room, limits, best, meter) {
  const advice = { nextBudget: null, budget: null, units: null, offers: null, buyers: null, releaseAnyOne: [], releaseTogether: [], unchecked: [] };
  const without = (field) => { const rest = { ...limits }; delete rest[field]; return rest; };
  const ask = (name, run, read) => {
    const { best: found, complete } = run();
    if (!complete) advice.unchecked.push(name);
    else if (found) advice[name] = read(found);
  };
  if (best) {
    if (limits.maxTotalCost !== undefined) {
      ask("nextBudget", () => searchPlans(room, without("maxTotalCost"), { target: best.units + 1, objective: byCost, meter }),
        (plan) => ({ totalCost: plan.cost, fulfilledUnits: plan.units }));
    }
    return advice;
  }
  const floor = limits.minimumUnits ?? 0;
  if (limits.maxTotalCost !== undefined) ask("budget", () => searchPlans(room, without("maxTotalCost"), { target: floor, objective: byCost, meter }), (plan) => plan.cost);
  if (limits.minimumUnits) ask("units", () => searchMostUnits(room, without("minimumUnits"), meter), (plan) => plan.units);
  if (limits.maxOffers !== undefined) ask("offers", () => searchPlans(room, without("maxOffers"), { target: floor, objective: byOffers, meter }), (plan) => plan.assignments.length);
  if (limits.minimumBuyers) ask("buyers", () => searchPlans(room, without("minimumBuyers"), { target: floor, objective: byBuyers, meter }), (plan) => plan.served);
  const required = limits.requiredBuyerIds ?? [];
  if (required.length) {
    ask("releaseTogether", () => searchPlans(room, limits, { target: floor, objective: byLeftOut, missing: true, meter }),
      (plan) => { const served = new Set(plan.assignments.flatMap((entry) => entry.buyerIds)); return required.filter((id) => !served.has(id)); });
    if (advice.releaseTogether.length === 1) {
      for (const id of required) {
        const { best: found, complete } = searchMostUnits(room, { ...limits, requiredBuyerIds: required.filter((other) => other !== id) }, meter);
        if (!complete) { advice.unchecked.push("releaseAnyOne"); break; }
        if (found) advice.releaseAnyOne.push(id);
      }
    }
  }
  return advice;
}

/**
 * Replans two rooms and lists what changed for each buyer. Buyers and offers
 * are matched by id, so both rooms must use the same currency.
 */
export function comparePlans(rawSaved, rawCurrent) {
  const saved = validateScenario(rawSaved);
  const current = validateScenario(rawCurrent);
  if (saved.currency !== current.currency) throw new ScenarioError(`Plans use different currencies: ${saved.currency} and ${current.currency}.`);
  const plans = [planPurchases(saved), planPurchases(current)];
  const placed = plans.map((plan, side) => {
    const places = new Map([saved, current][side].buyers.map((buyer) => [buyer.id, { offerId: null, merchant: null, quantity: buyer.quantity, totalCost: 0 }]));
    for (const entry of plan.assignments) {
      for (const id of entry.buyerIds) {
        const { quantity } = places.get(id);
        places.set(id, { offerId: entry.offerId, merchant: entry.merchant, quantity, totalCost: quantity * entry.unitPrice + entry.shippingPerBuyer });
      }
    }
    return places;
  });
  const labels = new Map([...saved.buyers, ...current.buyers].map(({ id, label }) => [id, label]));
  const changes = [...labels].map(([buyerId, label]) => ({ buyerId, label, before: placed[0].get(buyerId) ?? null, after: placed[1].get(buyerId) ?? null }))
    .filter(({ before, after }) => JSON.stringify(before) !== JSON.stringify(after))
    .sort((left, right) => compareText(left.buyerId, right.buyerId));
  const summary = ({ status, fulfilledUnits, totalCost, merchantCount }) => ({ status, fulfilledUnits, totalCost, merchantCount });
  return { currency: saved.currency, saved: summary(plans[0]), current: summary(plans[1]), changes };
}

/**
 * A room from a parsed JSON file: a room export, or a purchase plan saved by
 * the earlier standalone Common Cart, whose stored result is ignored.
 */
export function scenarioFromFile(parsed) {
  if (parsed?.format !== "common-cart-purchase-plan") return validateScenario(parsed);
  if (parsed.version !== 2) throw new ScenarioError("Only version 2 purchase plan files can be opened.");
  return validateScenario(parsed.scenario);
}

/** Keeps the room's limits valid after buyers leave or are replaced. */
export function planningForBuyers(planning, buyers) {
  if (!planning?.requiredBuyerIds) return planning;
  const ids = new Set(buyers.map(({ id }) => id));
  const { requiredBuyerIds, ...rest } = planning;
  const kept = requiredBuyerIds.filter((id) => ids.has(id));
  return kept.length ? { ...rest, requiredBuyerIds: kept } : rest;
}

function tierPriceForUnits(offer, units) {
  let price = offer.unitPrice;
  for (const tier of offer.tiers ?? []) {
    if (units >= tier.minimumUnits) price = tier.unitPrice;
  }
  return price;
}

/**
 * Supplier contingency experiment. One declared change to one offer —
 * withdrawal, reduced capacity, scaled prices, or delayed delivery — replanned
 * against the same buyer demand with the same bounded exact planner.
 * Lost and newly feasible orders compare baseline and contingency assignments
 * buyer by buyer; landed cost and fulfillment deltas are reported alongside.
 */
export function planContingency(rawScenario, rawExperiment) {
  const scenario = validateScenario(rawScenario);
  const experiment = validateContingencyExperiment(rawExperiment, scenario);
  const baseline = planMultiMerchant(scenario);
  const modified = applyContingencyExperiment(scenario, experiment);
  const contingency = planMultiMerchant(modified.scenario);
  const baselineServed = new Set(baseline.assignments.flatMap((entry) => entry.buyerIds));
  const contingencyServed = new Set(contingency.assignments.flatMap((entry) => entry.buyerIds));
  const buyerById = new Map(scenario.buyers.map((buyer) => [buyer.id, buyer]));
  const lostOrders = [...baselineServed].filter((id) => !contingencyServed.has(id)).sort(compareText)
    .map((id) => ({ buyerId: id, quantity: buyerById.get(id).quantity }));
  const newlyFeasible = [...contingencyServed].filter((id) => !baselineServed.has(id)).sort(compareText)
    .map((id) => ({ buyerId: id, quantity: buyerById.get(id).quantity }));
  return {
    experiment,
    description: contingencyDescription(experiment, scenario),
    baseline: planSummary(baseline),
    contingency: planSummary(contingency),
    fulfilledUnitsDelta: contingency.fulfilledUnits - baseline.fulfilledUnits,
    totalCostDelta: contingency.totalCost - baseline.totalCost,
    lostOrders,
    lostUnits: lostOrders.reduce((sum, entry) => sum + entry.quantity, 0),
    newlyFeasible,
    newlyFeasibleUnits: newlyFeasible.reduce((sum, entry) => sum + entry.quantity, 0),
    assignments: contingency.assignments,
    unserved: contingency.unserved,
    note: 'One declared supplier change replanned against identical buyer demand. Lost orders were covered before and are not after; newly feasible orders are the reverse. This is a planning experiment, not a forecast of supplier behavior.',
  };
}

function planSummary(plan) {
  return {
    status: plan.status, optimal: plan.optimal,
    fulfilledUnits: plan.fulfilledUnits, unservedUnits: plan.unservedUnits,
    totalCost: plan.totalCost, merchantCount: plan.merchantCount,
    merchants: plan.assignments.map((entry) => entry.merchant),
  };
}

function contingencyDescription(experiment, scenario) {
  const offer = scenario.offers.find((item) => item.id === experiment.offerId);
  const name = offer ? `${offer.merchant} / ${offer.id}` : experiment.offerId;
  switch (experiment.type) {
    case 'withdraw': return `Withdraw ${name}: the offer leaves the room.`;
    case 'capacity': return `Reduce ${name} capacity to ${experiment.capacity} units.`;
    case 'price': return `Scale ${name} band prices by ${experiment.priceMultiplier}.`;
    case 'delay': return `Delay ${name} delivery to ${experiment.deliveryDays} days.`;
    default: return 'Unknown experiment.';
  }
}

function validateContingencyExperiment(rawExperiment, scenario) {
  if (!rawExperiment || typeof rawExperiment !== 'object' || Array.isArray(rawExperiment)) {
    throw new ScenarioError('Contingency experiment must be an object.');
  }
  const allowed = new Set(['type', 'offerId', 'capacity', 'priceMultiplier', 'deliveryDays']);
  for (const key of Object.keys(rawExperiment)) {
    if (!allowed.has(key)) throw new ScenarioError(`Contingency experiment has unexpected field: ${key}.`);
  }
  const { type, offerId } = rawExperiment;
  if (!['withdraw', 'capacity', 'price', 'delay'].includes(type)) {
    throw new ScenarioError('Contingency experiment type must be withdraw, capacity, price, or delay.');
  }
  if (typeof offerId !== 'string' || !scenario.offers.some((offer) => offer.id === offerId)) {
    throw new ScenarioError('Contingency experiment must name an existing offer.');
  }
  const normalized = { type, offerId };
  if (type === 'capacity') {
    if (!Number.isInteger(rawExperiment.capacity) || rawExperiment.capacity < 0 || rawExperiment.capacity > MAX_UNITS) {
      throw new ScenarioError('Contingency capacity must be a whole number from 0 through 5,000.');
    }
    normalized.capacity = rawExperiment.capacity;
  }
  if (type === 'price') {
    if (typeof rawExperiment.priceMultiplier !== 'number' || !Number.isFinite(rawExperiment.priceMultiplier) || rawExperiment.priceMultiplier <= 0 || rawExperiment.priceMultiplier > 10) {
      throw new ScenarioError('Contingency price multiplier must be finite, above zero, and at most 10.');
    }
    normalized.priceMultiplier = rawExperiment.priceMultiplier;
  }
  if (type === 'delay') {
    if (!Number.isInteger(rawExperiment.deliveryDays) || rawExperiment.deliveryDays < 0 || rawExperiment.deliveryDays > 365) {
      throw new ScenarioError('Contingency delivery days must be a whole number from 0 through 365.');
    }
    normalized.deliveryDays = rawExperiment.deliveryDays;
  }
  return normalized;
}

function applyContingencyExperiment(scenario, experiment) {
  const offers = scenario.offers.filter((offer) => experiment.type !== 'withdraw' || offer.id !== experiment.offerId)
    .map((offer) => {
      if (offer.id !== experiment.offerId) return offer;
      if (experiment.type === 'capacity') return { ...offer, capacity: experiment.capacity };
      if (experiment.type === 'delay') return { ...offer, deliveryDays: experiment.deliveryDays };
      if (experiment.type === 'price') {
        const scale = (price) => Math.min(1_000_000, price * experiment.priceMultiplier);
        return { ...offer, unitPrice: scale(offer.unitPrice), tiers: offer.tiers?.map((tier) => ({ ...tier, unitPrice: scale(tier.unitPrice) })) };
      }
      return offer;
    });
  return { scenario: validateScenario({ ...scenario, offers }), experiment };
}

/**
 * Standard supplier-dependency set: withdraw every merchant used in the
 * baseline plan, one merchant at a time. Deterministic from the room inputs.
 */
export function standardContingencySet(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const baseline = planMultiMerchant(scenario);
  const merchants = [...new Set(baseline.assignments.map((entry) => entry.merchant))].sort(compareText);
  return merchants.map((merchant) => {
    const offerIds = scenario.offers.filter((offer) => offer.merchant === merchant).map((offer) => offer.id);
    return { merchant, experiments: offerIds.map((offerId) => ({ type: 'withdraw', offerId })) };
  });
}

export function planContingencies(rawScenario, rawExperiments) {
  const scenario = validateScenario(rawScenario);
  if (!Array.isArray(rawExperiments) || rawExperiments.length < 1 || rawExperiments.length > 25) {
    throw new ScenarioError('Contingency batch must contain 1 to 25 experiments.');
  }
  return rawExperiments.map((rawExperiment) => planContingency(scenario, rawExperiment));
}

/**
 * Merchant-facing contingency summary: aggregate deltas only, never buyer records.
 */
export function createMerchantContingencyReport(rawScenario, rawExperiment) {
  const scenario = validateScenario(rawScenario);
  const result = planContingency(scenario, rawExperiment);
  return {
    currency: scenario.currency,
    description: result.description,
    baselineFulfilledUnits: result.baseline.fulfilledUnits,
    contingencyFulfilledUnits: result.contingency.fulfilledUnits,
    fulfilledUnitsDelta: result.fulfilledUnitsDelta,
    baselineTotalCost: result.baseline.totalCost,
    contingencyTotalCost: result.contingency.totalCost,
    totalCostDelta: result.totalCostDelta,
    lostUnits: result.lostUnits,
    newlyFeasibleUnits: result.newlyFeasibleUnits,
    optimal: result.contingency.optimal,
    note: 'Aggregate contingency projection only: units and landed totals. No buyer records are included. This is a planning experiment, not an order or a verified saving.',
  };
}

/**
 * Merchant-facing plan summary: aggregates per merchant with no buyer records.
 * Organizer detail (buyer ids and labels) never enters this contract.
 */
export function createMerchantPlanReport(plan, rawScenario) {
  const scenario = validateScenario(rawScenario);
  if (!plan || typeof plan !== 'object' || !Array.isArray(plan.assignments)) {
    throw new ScenarioError('Multi-merchant plan is required to summarize merchant projections.');
  }
  const byMerchant = new Map();
  for (const entry of plan.assignments) {
    const current = byMerchant.get(entry.merchant) ?? { merchant: entry.merchant, offers: 0, buyers: 0, units: 0, totalCost: 0 };
    current.offers += 1;
    current.buyers += entry.buyerIds.length;
    current.units += entry.units;
    current.totalCost += entry.totalCost;
    byMerchant.set(entry.merchant, current);
  }
  return {
    currency: scenario.currency,
    optimal: plan.optimal === true,
    status: plan.status,
    merchants: [...byMerchant.values()].sort((left, right) => compareText(left.merchant, right.merchant)),
    fulfilledUnits: plan.fulfilledUnits,
    unservedUnits: plan.unservedUnits,
    totalCost: plan.totalCost,
    note: 'Aggregate projections only: merchant, offer count, buyer count, units, and landed total. No buyer records are included. This is a planning projection, not an order or a verified saving.',
  };
}

/**
 * Additional whole units needed to unlock the next cheaper quantity band
 * for one offer, or an explicit reason the band is unreachable.
 */
export function unitsToNextTier(rawScenario, offerId) {
  const scenario = validateScenario(rawScenario);
  const result = evaluateOffer(scenario, offerId);
  const selectedIndex = result.activeTierIndex ?? 0;
  const next = result.tierProgress.find((tier) => tier.index === selectedIndex + 1);
  const emptySuppliers = { supplierBuyerIds: [], supplierBuyerCount: 0, supplierUnits: 0 };
  const base = {
    offerId: result.offer.id,
    merchant: result.offer.merchant,
    currentUnits: result.fulfilledUnits,
    currentTierIndex: result.activeTierIndex,
    nextMinimum: next?.minimumUnits ?? null,
    nextPrice: next?.unitPrice ?? null,
    compatibleUnitsAtNext: next?.compatibleUnits ?? null,
    allocatedUnitsAtNext: next?.allocatedUnits ?? null,
    unitsNeeded: null,
    reachable: false,
    reason: "",
    ...emptySuppliers
  };
  if (!next) {
    return {
      ...base,
      reason: result.tierProgress.length <= 1
        ? "No cheaper quantity tier is declared."
        : "No cheaper quantity tier remains after the selected band."
    };
  }
  if (next.minimumUnits > result.offer.capacity) {
    return { ...base, reason: "The next cheaper tier's minimum exceeds this offer's capacity." };
  }
  const currentIds = new Set(result.selectedBuyerIds);
  const suppliers = scenario.buyers.filter((buyer) => {
    if (currentIds.has(buyer.id)) return false;
    return incompatibilityReasons(buyer, {
      ...result.offer,
      unitPrice: next.unitPrice,
      shippingPerBuyer: chargedShipping(result.offer)
    }).length === 0;
  });
  const supplierUnits = suppliers.reduce((sum, buyer) => sum + buyer.quantity, 0);
  const supplierFields = {
    supplierBuyerIds: suppliers.map((buyer) => buyer.id),
    supplierBuyerCount: suppliers.length,
    supplierUnits
  };
  const unitsNeeded = next.unitsShort;
  if (next.qualifies) {
    return {
      ...base,
      ...supplierFields,
      unitsNeeded: 0,
      reachable: true,
      reason: "The cheaper band already fits a whole-order cohort. The allocator kept the larger current cohort."
    };
  }
  const packingBlocked = next.compatibleUnits >= next.minimumUnits && next.allocatedUnits < next.minimumUnits;
  return {
    ...base,
    ...supplierFields,
    unitsNeeded,
    reachable: false,
    reason: packingBlocked
      ? "Compatible demand exists, but whole orders cannot pack into the next cheaper band inside capacity."
      : "Compatible whole-order demand cannot reach the next cheaper tier."
  };
}

export function capacityBar(rawScenario, offerId) {
  const scenario = validateScenario(rawScenario);
  const result = evaluateOffer(scenario, offerId);
  const gap = unitsToNextTier(scenario, offerId);
  return {
    offerId: result.offer.id,
    merchant: result.offer.merchant,
    filledUnits: result.fulfilledUnits,
    capacity: result.offer.capacity,
    minimumUnits: result.offer.minimumUnits,
    nextTierThreshold: gap.nextMinimum,
    leftoverUnits: Math.max(0, result.offer.capacity - result.fulfilledUnits),
    qualifies: result.qualifies
  };
}

const EXCLUSION_CODES = ["price", "delivery", "variant", "category", "budget", "capacity_leftover", "quantity_vs_capacity", "minimum"];

export function groupExclusionReasons(rawScenario, offerId) {
  const scenario = validateScenario(rawScenario);
  const result = evaluateOffer(scenario, offerId);
  const buyers = new Map(scenario.buyers.map((buyer) => [buyer.id, buyer]));
  const groups = new Map();
  const add = (code, buyerId) => {
    const current = groups.get(code) ?? { code, count: 0, buyerIds: [] };
    current.count += 1;
    current.buyerIds.push(buyerId);
    groups.set(code, current);
  };
  for (const outcome of result.buyerOutcomes) {
    if (outcome.status === "included") continue;
    if (outcome.status === "capacity") {
      const buyer = buyers.get(outcome.buyerId);
      add(buyer && buyer.quantity > result.offer.capacity ? "quantity_vs_capacity" : "capacity_leftover", outcome.buyerId);
      continue;
    }
    if (outcome.status === "minimum") {
      add("minimum", outcome.buyerId);
      continue;
    }
    for (const reason of outcome.reasons) add(reason, outcome.buyerId);
  }
  return EXCLUSION_CODES.filter((code) => groups.has(code)).map((code) => groups.get(code));
}

const EXCLUSION_COUNT_TITLES = {
  price: "Price",
  delivery: "Delivery",
  variant: "Variant",
  category: "Category",
  budget: "Budget",
  capacity_leftover: "Capacity leftover",
  quantity_vs_capacity: "Quantity vs remaining capacity",
  minimum: "Below minimum"
};

/** Merchant-safe exclusion reason counts. Counts only. Omits labels, IDs, budgets, and allocations. */
export function createExclusionCountsMarkdown(rawScenario, offerId) {
  const result = evaluateOffer(rawScenario, offerId);
  const groups = groupExclusionReasons(rawScenario, offerId).map((group) => ({
    code: group.code,
    count: group.count
  }));
  const excludedCount = result.buyerOutcomes.filter((outcome) => outcome.status !== "included").length;
  const lines = [
    `# Common Cart exclusion counts`,
    ``,
    `- Merchant: ${result.offer.merchant}`,
    `- Category: ${result.offer.category}`,
    `- Variant: ${result.offer.variant}`,
    `- Fulfillment: ${result.offer.fulfillment}`,
    `- Included buyers: ${result.deliveredBuyers}`,
    `- Excluded buyers: ${excludedCount}`,
    ``,
    `## Reason counts`,
    ...(groups.length === 0
      ? ["- No buyers are excluded from this offer."]
      : groups.map((group) => `- ${EXCLUSION_COUNT_TITLES[group.code] ?? group.code}: ${group.count}`)),
    ``,
    `These counts omit private buyer labels, IDs, budgets, and allocations.`
  ];
  return `${lines.join("\n")}\n`;
}

function compareResults(left, right) {
  if (left.qualifies !== right.qualifies) return left.qualifies ? -1 : 1;
  return right.fulfilledUnits - left.fulfilledUnits
    || right.savings - left.savings
    || right.deliveredBuyers - left.deliveredBuyers
    || left.totalCost - right.totalCost
    || compareText(left.offer.id, right.offer.id);
}

export function aggregateDemand(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const groups = new Map();
  for (const entry of scenario.buyers) {
    const key = normalizeText(entry.category);
    const current = groups.get(key) ?? {
      category: entry.category,
      buyerCount: 0,
      units: 0,
      priceFloor: Infinity,
      priceCeiling: -Infinity,
      earliestDelivery: Infinity,
      latestDelivery: -Infinity,
      variants: new Map()
    };
    current.buyerCount += 1;
    current.units += entry.quantity;
    current.priceFloor = Math.min(current.priceFloor, entry.maxUnitPrice);
    current.priceCeiling = Math.max(current.priceCeiling, entry.maxUnitPrice);
    current.earliestDelivery = Math.min(current.earliestDelivery, entry.latestDeliveryDays);
    current.latestDelivery = Math.max(current.latestDelivery, entry.latestDeliveryDays);
    entry.allowedVariants.forEach((variant) => {
      const key = normalizeText(variant);
      if (!current.variants.has(key)) current.variants.set(key, variant);
    });
    groups.set(key, current);
  }
  return [...groups.values()].map((group) => ({ ...group, variants: [...group.variants.values()].sort() }));
}

export function deliveryHeatmap(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const buckets = [
    { key: "0-3", label: "0 to 3 days", min: 0, max: 3, buyerCount: 0, units: 0 },
    { key: "4-7", label: "4 to 7 days", min: 4, max: 7, buyerCount: 0, units: 0 },
    { key: "8-14", label: "8 to 14 days", min: 8, max: 14, buyerCount: 0, units: 0 },
    { key: "15-30", label: "15 to 30 days", min: 15, max: 30, buyerCount: 0, units: 0 },
    { key: "31-365", label: "31 to 365 days", min: 31, max: 365, buyerCount: 0, units: 0 }
  ];
  for (const buyer of scenario.buyers) {
    const bucket = buckets.find((entry) => buyer.latestDeliveryDays >= entry.min && buyer.latestDeliveryDays <= entry.max);
    bucket.buyerCount += 1;
    bucket.units += buyer.quantity;
  }
  return {
    buyerCount: scenario.buyers.length,
    units: scenario.buyers.reduce((sum, buyer) => sum + buyer.quantity, 0),
    buckets
  };
}

export function createDeliveryHeatmapCsv(rawScenario) {
  const map = deliveryHeatmap(rawScenario);
  const rows = [["Bucket", "Earliest day", "Latest day", "Buyers", "Units"]];
  for (const bucket of map.buckets) {
    rows.push([bucket.label, bucket.min, bucket.max, bucket.buyerCount, bucket.units]);
  }
  rows.push(["All buckets", "", "", map.buyerCount, map.units]);
  return `${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}\r\n`;
}

function buyerAcceptsVariant(buyer, variantKey) {
  return buyer.allowedVariants.some((variant) => normalizeText(variant) === variantKey);
}

/**
 * Merchant-facing counts of buyers whose accepted variants include each
 * offered variant. Pairwise cells count buyers who accept both variants.
 * Buyer labels, IDs, budgets, and allocations are omitted.
 */
export function variantOverlapMatrix(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const offered = [];
  const indexByKey = new Map();
  for (const offer of scenario.offers) {
    const key = normalizeText(offer.variant);
    if (!indexByKey.has(key)) {
      indexByKey.set(key, offered.length);
      offered.push({ key, variant: offer.variant, offerCount: 0 });
    }
    offered[indexByKey.get(key)].offerCount += 1;
  }
  const variants = offered.map((entry) => {
    const matching = scenario.buyers.filter((buyer) => buyerAcceptsVariant(buyer, entry.key));
    return {
      variant: entry.variant,
      offerCount: entry.offerCount,
      buyerCount: matching.length,
      units: matching.reduce((sum, buyer) => sum + buyer.quantity, 0)
    };
  });
  const cells = offered.map((row) => offered.map((column) => {
    const matching = scenario.buyers.filter((buyer) => buyerAcceptsVariant(buyer, row.key) && buyerAcceptsVariant(buyer, column.key));
    return {
      rowVariant: row.variant,
      columnVariant: column.variant,
      buyerCount: matching.length,
      units: matching.reduce((sum, buyer) => sum + buyer.quantity, 0)
    };
  }));
  return { variants, cells };
}

export function createVariantOverlapCsv(rawScenario) {
  const matrix = variantOverlapMatrix(rawScenario);
  const rows = [["Accepted variant", ...matrix.variants.map((entry) => entry.variant)]];
  for (const [index, row] of matrix.cells.entries()) {
    rows.push([matrix.variants[index].variant, ...row.map((cell) => cell.buyerCount)]);
  }
  rows.push([]);
  rows.push(["Variant", "Offers", "Buyers", "Units"]);
  for (const entry of matrix.variants) {
    rows.push([entry.variant, entry.offerCount, entry.buyerCount, entry.units]);
  }
  return `${rows.map((row) => row.map(escapeCsvCell).join(",")).join("\r\n")}\r\n`;
}

function markdownTableCell(value) {
  return String(value).replaceAll("|", "\\|").replaceAll("\n", " ");
}

/** Merchant-facing overlap counts as Markdown. Labels, IDs, budgets, and allocations are omitted. */
export function createVariantOverlapMarkdown(rawScenario) {
  const matrix = variantOverlapMatrix(rawScenario);
  const header = ["Accepted variant", ...matrix.variants.map((entry) => entry.variant)].map(markdownTableCell);
  const divider = header.map(() => "---");
  const body = matrix.cells.map((row, index) => [
    markdownTableCell(matrix.variants[index].variant),
    ...row.map((cell) => String(cell.buyerCount))
  ]);
  const totalsHeader = ["Variant", "Offers", "Buyers", "Units"];
  const totals = matrix.variants.map((entry) => [
    markdownTableCell(entry.variant),
    String(entry.offerCount),
    String(entry.buyerCount),
    String(entry.units)
  ]);
  const lines = [
    `# Common Cart variant overlap`,
    ``,
    `Buyer counts whose accepted variants include each offered variant. Pairwise cells are overlaps. Labels, IDs, budgets, and allocations are omitted.`,
    ``,
    `| ${header.join(" | ")} |`,
    `| ${divider.join(" | ")} |`,
    ...body.map((row) => `| ${row.join(" | ")} |`),
    ``,
    `| ${totalsHeader.join(" | ")} |`,
    `| ${totalsHeader.map(() => "---").join(" | ")} |`,
    ...totals.map((row) => `| ${row.join(" | ")} |`),
    ``
  ];
  return `${lines.join("\n")}\n`;
}

export function encodeScenario(rawScenario) {
  const scenario = validateScenario(rawScenario);
  const bytes = new TextEncoder().encode(JSON.stringify(scenario));
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  const encoded = btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  if (encoded.length > MAX_SHARE_LENGTH) throw new ScenarioError("This scenario is too large for a share link. Export JSON instead.");
  return encoded;
}

export function encodeRedactedScenario(rawScenario) {
  return encodeScenario(redactBuyerLabels(rawScenario));
}

export function decodeScenario(value) {
  if (typeof value !== "string") throw new ScenarioError("Shared scenario must be a string.");
  if (value.length === 0 || value.length > MAX_SHARE_LENGTH) throw new ScenarioError("Shared scenario is empty or too large.");
  const padded = value.replaceAll("-", "+").replaceAll("_", "/").padEnd(Math.ceil(value.length / 4) * 4, "=");
  let binary;
  try {
    binary = atob(padded);
  } catch {
    throw new ScenarioError("Shared scenario is not valid base64.");
  }
  let text;
  try {
    const bytes = Uint8Array.from(binary, (character) => character.charCodeAt(0));
    text = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new ScenarioError("Shared scenario is not valid UTF-8.");
  }
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch (error) {
    throw new ScenarioError(`Shared scenario is not valid JSON${jsonSyntaxHint(error)}.`);
  }
  return validateScenario(parsed);
}

function jsonSyntaxHint(error) {
  const message = String(error?.message ?? "").replace(/\s+/g, " ").trim();
  if (!message) return "";
  const lineColumn = message.match(/line (\d+)(?: column (\d+))?/i);
  if (lineColumn?.[2]) return ` (line ${lineColumn[1]}, column ${lineColumn[2]})`;
  if (lineColumn) return ` (line ${lineColumn[1]})`;
  const position = message.match(/position (\d+)/i);
  if (position) return ` (at position ${position[1]})`;
  return ` (${message})`;
}


export const CART_REVIEW_TOOLS = Object.freeze([
  { id: "minimum", title: "Minimum-order relaxation preview" },
  { id: "capacity", title: "Capacity increase previews" },
  { id: "delivery", title: "Delivery slack by included order" },
  { id: "shipping", title: "Shipping exposure and headroom" },
  { id: "withdrawal", title: "Winner withdrawal stress" },
  { id: "frontier", title: "Same-cohort offer alternatives" },
  { id: "stranded", title: "Unserved buyer reasons" },
  { id: "dependency", title: "Sole-offer dependency" },
  { id: 'coverage', title: 'Buyer option coverage' },
  { id: 'multimerchant', title: 'Multi-merchant plan' },
  { id: 'contingency', title: 'Supplier withdrawal dependency' },
]);

/** On-demand organizer analysis. Never changes matching inputs or places orders. */
export function analyzeCartReview(rawScenario, tool) {
  const scenario = validateScenario(rawScenario);
  const selected = CART_REVIEW_TOOLS.find((entry) => entry.id === tool);
  if (!selected) throw new ScenarioError('Choose a supported organizer review.');
  const market = evaluateMarket(scenario);
  const qualified = market.results.filter((result) => result.qualifies);
  const report = (columns, rows, note) => ({ tool, title: selected.title, currency: scenario.currency, columns, rows, note });
  switch (tool) {
    case 'coverage':
      return report(['Private buyer', 'Requested units', 'Offers including this buyer', 'Merchant options'], scenario.buyers.map((buyer) => {
        const options = qualified.filter((result) => result.selectedBuyerIds.includes(buyer.id));
        return [buyer.label, buyer.quantity, options.length, options.map((result) => result.offer.merchant).join(', ') || 'None'];
      }), 'Counts use the actual whole-order allocation of each offer in this room. Offers are alternatives, not simultaneous purchases; no inventory is reserved.');
    case "dependency": {
      return report(['Merchant', 'Buyers with no other allocated option', 'Dependent units'], qualified.map((result) => {
        const dependent = scenario.buyers.filter((buyer) => result.selectedBuyerIds.includes(buyer.id) && !qualified.some((other) => other.offer.id !== result.offer.id && other.selectedBuyerIds.includes(buyer.id)));
        return [result.offer.merchant, dependent.length, dependent.reduce((sum, buyer) => sum + buyer.quantity, 0)];
      }), 'Dependency is measured against current allocated cohorts. Removing an offer may change other allocations; this is an exposure count, not a forecast.');
    }
    case "stranded": {
      return report(['Private buyer', 'Requested units', 'Current reasons across offers'], scenario.buyers.filter((buyer) => !qualified.some((result) => result.selectedBuyerIds.includes(buyer.id))).map((buyer) => {
        const counts = new Map();
        for (const result of market.results) for (const reason of result.buyerOutcomes.find((outcome) => outcome.buyerId === buyer.id).reasons) counts.set(reason, (counts.get(reason) ?? 0) + 1);
        return [buyer.label, buyer.quantity, [...counts].sort(([a], [b]) => compareText(a, b)).map(([reason, count]) => reason + ': ' + count).join('; ') || 'No offers'];
      }), 'Shows buyers included by no current qualified offer. Reasons describe the evaluated price band of each offer; relaxing a reason does not guarantee qualification.');
    }
    case "frontier": {
      const cohort = (result) => JSON.stringify([...result.selectedBuyerIds].sort());
      return report(['Merchant', 'Units', 'Landed total', 'Delivery days', 'Strictly better same-cohort alternatives'], qualified.map((result) => {
        const better = qualified.filter((other) => other.offer.id !== result.offer.id && cohort(other) === cohort(result) && other.totalCost <= result.totalCost && other.offer.deliveryDays <= result.offer.deliveryDays && (other.totalCost < result.totalCost || other.offer.deliveryDays < result.offer.deliveryDays));
        return [result.offer.merchant, result.fulfilledUnits, result.totalCost, result.offer.deliveryDays, better.map((other) => other.offer.merchant).join(', ') || 'None on these measures'];
      }), 'Compares landed cost and delivery only for exactly the same allocated buyer IDs. Different cohorts, merchant quality, and unmodeled terms are not ranked as equivalent.');
    }
    case "withdrawal": {
      if (!market.winner) return report(['Withdrawn buyer', 'Withdrawn units', 'Other originally served units', 'Other original units still served', 'Other original units lost'], [], 'No qualified winner exists to stress.');
      const winning = market.winner;
      return report(['Withdrawn buyer', 'Withdrawn units', 'Other originally served units', 'Other original units still served', 'Other original units lost'], scenario.buyers.filter((buyer) => winning.selectedBuyerIds.includes(buyer.id)).map((buyer) => {
        const buyers = scenario.buyers.filter((entry) => entry.id !== buyer.id);
        const remaining = { ...scenario, buyers, planning: planningForBuyers(scenario.planning, buyers) };
        const result = evaluateOffer(remaining, winning.offer.id);
        const originalOther = scenario.buyers.filter((entry) => entry.id !== buyer.id && winning.selectedBuyerIds.includes(entry.id));
        const originalUnits = originalOther.reduce((sum, entry) => sum + entry.quantity, 0);
        const retained = originalOther.filter((entry) => result.selectedBuyerIds.includes(entry.id)).reduce((sum, entry) => sum + entry.quantity, 0);
        return [buyer.label, buyer.quantity, originalUnits, retained, originalUnits - retained];
      }), 'Rematches only the current winning offer after one included buyer withdraws. Other buyers can fill freed capacity. Lost units exclude the withdrawn order; this is not a withdrawal probability.');
    }
    case "shipping": {
      return report(['Merchant', 'Included buyers', 'Shipping total', 'Landed total', 'Shipping share (%)', 'Item ceilings exceeded after shipping', 'Least remaining ceiling'], qualified.map((result) => {
        const shipping = result.allocations.reduce((sum, allocation) => sum + allocation.shippingCost, 0);
        const headrooms = result.allocations.map((allocation) => {
          const buyer = scenario.buyers.find((entry) => entry.id === allocation.buyerId);
          return Math.min(buyer.quantity * buyer.maxUnitPrice, buyer.maxOrderTotal ?? Infinity) - allocation.totalCost;
        });
        return [result.offer.merchant, result.deliveredBuyers, shipping, result.totalCost, result.totalCost > 0 ? shipping / result.totalCost * 100 : null, result.allocations.filter((allocation) => allocation.exceedsCeilingAfterShipping).length, Math.min(...headrooms)];
      }), 'Pickup shipping is zero. Item-price ceilings and optional landed-order budgets remain different constraints; negative item-ceiling headroom is shown honestly. A zero landed total has no shipping percentage.');
    }
    case "delivery": {
      return report(['Merchant', 'Private buyer', 'Units', 'Delivery days', 'Buyer deadline days', 'Remaining days'], qualified.flatMap((result) => result.allocations.map((allocation) => {
        const buyer = scenario.buyers.find((entry) => entry.id === allocation.buyerId);
        return [result.offer.merchant, buyer.label, buyer.quantity, result.offer.deliveryDays, buyer.latestDeliveryDays, buyer.latestDeliveryDays - result.offer.deliveryDays];
      })), 'Slack is the declared buyer deadline minus promised delivery for included orders. Zero slack means no modeled delay tolerance; this is not a delivery reliability estimate.');
    }
    case "capacity": {
      return report(['Merchant', 'Current capacity', 'Preview capacity', 'Current fulfilled units', 'Preview fulfilled units', 'Unit difference'], market.ranked.slice(0, 5).flatMap((original) => {
        const capacities = [...new Set([0.1, 0.25, 0.5].map((factor) => Math.min(MAX_UNITS, original.offer.capacity + Math.max(1, Math.ceil(original.offer.capacity * factor)))))] .filter((capacity) => capacity > original.offer.capacity);
        return capacities.map((capacity) => {
          const result = evaluateOffer(scenario, { ...original.offer, capacity });
          return [original.offer.merchant, original.offer.capacity, capacity, original.fulfilledUnits, result.fulfilledUnits, result.fulfilledUnits - original.fulfilledUnits];
        });
      }), 'Preview the first five currently ranked offers at capacity increases of 10%, 25%, and 50%, rounded up and capped at 5,000. Duplicate capacities are omitted. Prices, tiers, demand, and all other terms stay fixed; no merchant capacity is verified.');
    }
    case "minimum": {
      return report(['Merchant', 'Current base minimum', 'Preview base minimum', 'Current fulfilled units', 'Preview fulfilled units', 'Preview included buyers'], market.results.map((original) => {
        const result = evaluateOffer(scenario, { ...original.offer, minimumUnits: 1 });
        return [original.offer.merchant, original.offer.minimumUnits, 1, original.fulfilledUnits, result.fulfilledUnits, result.deliveredBuyers];
      }), 'Counterfactual only: set the base minimum to one unit while preserving capacity, prices, tier thresholds, shipping, and buyer constraints. This does not imply that a merchant will agree.');
    }
    case "multimerchant": {
      const plan = planMultiMerchant(scenario);
      const rows = plan.assignments.map((entry) => {
        const offer = scenario.offers.find((item) => item.id === entry.offerId);
        return [entry.merchant, entry.offerId, entry.buyerIds.length, entry.units, entry.unitPrice, entry.shippingCost, entry.totalCost];
      });
      rows.push(['Unserved demand', '—', plan.unserved.length, plan.unservedUnits, '', '', '']);
      return report(['Merchant', 'Offer', 'Buyers', 'Units', 'Unit price', 'Shipping', 'Order total'], rows,
        `Bounded exact plan (${plan.status}; ${plan.evaluatedNodes} nodes${scenario.planning ? '; purchase limits applied' : ''}): maximum fulfilled units, then minimum landed cost, then fewest merchants, then deterministic order. Winner comparison: ${market.winner ? `${market.winner.offer.merchant} fills ${market.winner.fulfilledUnits} of ${market.totalRequestedUnits} units at ${market.winner.totalCost}` : 'no qualified single offer'}. This is a planning projection, not an order or a verified saving.`);
    }
    case "contingency": {
      const set = standardContingencySet(scenario);
      const rows = set.map(({ merchant, experiments }) => {
        const combined = planContingencies(scenario, experiments);
        const lost = combined.reduce((sum, result) => sum + result.lostUnits, 0);
        const gained = combined.reduce((sum, result) => sum + result.newlyFeasibleUnits, 0);
        const first = combined[0];
        return [merchant, experiments.length, first.baseline.fulfilledUnits, first.contingency.fulfilledUnits, lost, gained, first.totalCostDelta];
      });
      return report(['Merchant withdrawn', 'Offers removed', 'Baseline units', 'Contingency units', 'Lost units', 'Newly feasible units', 'Landed cost delta'], rows,
        'Withdraws each planned merchant in turn and replans identical demand with the bounded exact planner. Lost units were covered before and are not after. This measures exposure in the current room, not a probability of withdrawal.');
    }
    default: throw new ScenarioError('Review is unavailable.');
  }
}


export function createCartReviewPacket(rawScenario, tool) {
  const scenario = validateScenario(rawScenario);
  const packet = { format: 'common-cart-review', version: 1, tool, scenario, inputJSON: JSON.stringify(scenario), review: analyzeCartReview(scenario, tool) };
  if (new TextEncoder().encode(JSON.stringify(packet)).length > 1048576) throw new ScenarioError('Review packet exceeds 1 MiB. Choose a narrower review.');
  return packet;
}

export function replayCartReviewPacket(candidate) {
  const fields = ['format', 'version', 'tool', 'scenario', 'inputJSON', 'review'];
  if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate) || Object.keys(candidate).length !== fields.length || !fields.every((field) => Object.hasOwn(candidate, field)) || candidate.format !== 'common-cart-review' || candidate.version !== 1) throw new ScenarioError('Unsupported review packet.');
  const current = createCartReviewPacket(candidate.scenario, candidate.tool);
  if (candidate.inputJSON !== current.inputJSON) throw new ScenarioError('Review input snapshot changed. Run a new review.');
  const supplied = candidate.review, expected = current.review;
  if (!supplied || typeof supplied !== 'object' || Array.isArray(supplied) || Object.keys(supplied).length !== Object.keys(expected).length || !Object.keys(expected).every((field) => Object.hasOwn(supplied, field))) throw new ScenarioError('Review result fields changed.');
  for (const field of ['tool', 'title', 'currency', 'note']) if (supplied[field] !== expected[field]) throw new ScenarioError('Review result does not match the input snapshot.');
  if (!Array.isArray(supplied.columns) || supplied.columns.length !== expected.columns.length || expected.columns.some((value, index) => !Object.hasOwn(supplied.columns, index) || supplied.columns[index] !== value) || !Array.isArray(supplied.rows) || supplied.rows.length !== expected.rows.length || expected.rows.some((row, index) => !Object.hasOwn(supplied.rows, index) || !Array.isArray(supplied.rows[index]) || supplied.rows[index].length !== row.length || row.some((value, column) => !Object.hasOwn(supplied.rows[index], column) || supplied.rows[index][column] !== value))) throw new ScenarioError('Review result does not match the input snapshot.');
  return current;
}
