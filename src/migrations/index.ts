import * as migration_20261119_034459_khoi_tao from './20261119_034459_khoi_tao';
import * as migration_20261119_043709_sua_sau_ra_soat_codex from './20261119_043709_sua_sau_ra_soat_codex';
import * as migration_20261119_044751_slug_cu from './20261119_044751_slug_cu';
import * as migration_20261119_064404_bo_san_pham from './20261119_064404_bo_san_pham';

export const migrations = [
  {
    up: migration_20261119_034459_khoi_tao.up,
    down: migration_20261119_034459_khoi_tao.down,
    name: '20261119_034459_khoi_tao',
  },
  {
    up: migration_20261119_043709_sua_sau_ra_soat_codex.up,
    down: migration_20261119_043709_sua_sau_ra_soat_codex.down,
    name: '20261119_043709_sua_sau_ra_soat_codex',
  },
  {
    up: migration_20261119_044751_slug_cu.up,
    down: migration_20261119_044751_slug_cu.down,
    name: '20261119_044751_slug_cu',
  },
  {
    up: migration_20261119_064404_bo_san_pham.up,
    down: migration_20261119_064404_bo_san_pham.down,
    name: '20261119_064404_bo_san_pham'
  },
];
