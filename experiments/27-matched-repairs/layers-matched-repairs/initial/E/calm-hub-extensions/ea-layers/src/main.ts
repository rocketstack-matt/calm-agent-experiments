import { serve } from '../../provider.js';
import { projectLens } from './project.js';

serve('ea-layers', projectLens, 8092);
