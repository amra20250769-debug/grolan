import { CoverKey } from '../types/planner';

export const ASSETS = {
  welcomeDesk: '/src/assets/images/welcome_sunlit_desk_1798451917399.jpg',
  journalTea: '/src/assets/images/journal_morning_tea_1798451922605.jpg',
  bookCovers: {
    creative: '/src/assets/images/book_cover_creative_1798451919596.jpg',
    botanical: '/src/assets/images/book_cover_botanical_1798451920641.jpg',
    celestial: '/src/assets/images/book_cover_celestial_1798451919924.jpg',
    coastal: '/src/assets/images/book_cover_coastal_1798451919737.jpg',
    editorial: '/src/assets/images/book_cover_creative_1798451919596.jpg',
  } satisfies Record<CoverKey, string>,
} as const;
