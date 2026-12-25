import { serve } from '../../service.js';
import { projectLayers } from './project.js';

serve({ id: 'ea-layers', project: projectLayers }, 8092);
