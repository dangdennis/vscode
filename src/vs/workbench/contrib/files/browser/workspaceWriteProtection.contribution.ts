/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Disposable, MutableDisposable } from '../../../../base/common/lifecycle.js';
import { localize, localize2 } from '../../../../nls.js';
import { Action2, registerAction2 } from '../../../../platform/actions/common/actions.js';
import { ServicesAccessor } from '../../../../platform/instantiation/common/instantiation.js';
import { IWorkbenchContribution, registerWorkbenchContribution2, WorkbenchPhase } from '../../../common/contributions.js';
import { IStatusbarEntryAccessor, IStatusbarService, StatusbarAlignment } from '../../../services/statusbar/browser/statusbar.js';
import { IWorkspaceWriteProtection } from '../../../services/workingCopy/common/workspaceWriteProtection.js';

const toggleCommand = 'workbench.action.toggleReadOnlyWorkspace';

registerAction2(class extends Action2 {
	constructor() {
		super({
			id: toggleCommand,
			title: localize2('toggleWorkspaceProtection', "Toggle Read-Only Workspace Mode"),
			f1: true
		});
	}

	run(accessor: ServicesAccessor): void {
		accessor.get(IWorkspaceWriteProtection).toggle();
	}
});

class WorkspaceProtectionIndicator extends Disposable implements IWorkbenchContribution {
	static readonly ID = 'workbench.contrib.workspaceProtectionIndicator';

	private readonly entry = this._register(new MutableDisposable<IStatusbarEntryAccessor>());

	constructor(
		@IWorkspaceWriteProtection protection: IWorkspaceWriteProtection,
		@IStatusbarService statusbar: IStatusbarService
	) {
		super();

		const render = (enabled: boolean) => {
			if (!enabled) {
				this.entry.clear();
				return;
			}

			const name = localize('workspaceProtectionName', "Read-Only Workspace");
			this.entry.value = statusbar.addEntry({
				name,
				text: '$(lock) ' + name,
				ariaLabel: name,
				tooltip: localize('workspaceProtectionTooltip', "Turn off read-only workspace mode"),
				command: toggleCommand
			}, WorkspaceProtectionIndicator.ID, StatusbarAlignment.LEFT, 100);
		};

		this._register(protection.onDidChange(render));
		render(protection.enabled);
	}
}

registerWorkbenchContribution2(WorkspaceProtectionIndicator.ID, WorkspaceProtectionIndicator, WorkbenchPhase.AfterRestored);
