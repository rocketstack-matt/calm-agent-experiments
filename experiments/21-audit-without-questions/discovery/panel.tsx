import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { expect, it, vi } from 'vitest';
import { ExtensionService } from './service/extension-service.js';
import { DiagramLensView } from './extensions/lens/DiagramLensView.js';
import core from '../../calm-diagram/src/lens/core.json' with {type:'json'};

it('draws a node and reads a real panel block through the Hub lens', async () => {
    vi.spyOn(ExtensionService.prototype, 'fetchLensNotation').mockResolvedValue({});
    vi.spyOn(ExtensionService.prototype, 'fetchCoreNotation').mockResolvedValue(core);
    vi.spyOn(ExtensionService.prototype, 'fetchDecoratorViews').mockResolvedValue([]);
    vi.spyOn(ExtensionService.prototype, 'call').mockResolvedValue({
        hubApi:0,kind:'graph',graph:{nodes:[{id:'orders',label:'Order status',calm:['orders']}]},
        panels:[{title:'Migration',blocks:[{type:'alert',tone:'warning',text:'Read from revision 42'}]}],
    });
    const lens={id:'c4',title:'Context',route:'lens',notation:'notation.json'};
    const extension={id:'c4',name:'Context',hubApi:0,routes:[{id:'lens',method:'GET',path:'/lens/{namespace}',scope:'read',readOnly:true}],contributes:{'diagram-lens':[lens]}};
    render(<MemoryRouter><DiagramLensView extension={extension} lens={lens} context={{namespace:'finos',resourceType:'architectures',resourceId:'orders',version:'1.0.0'}} params={{}} onParamsChange={vi.fn()} onSelectElement={vi.fn()} /></MemoryRouter>);
    expect(await screen.findByRole('button',{name:'Order status'},{timeout:5000})).toBeInTheDocument();
    expect(screen.getByRole('complementary',{name:'Lens notes'})).toHaveTextContent('Read from revision 42');
},10000);
