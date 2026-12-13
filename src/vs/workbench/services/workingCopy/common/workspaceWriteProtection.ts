/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { Emitter, Event } from '../../../../base/common/event.js';
import { Disposable } from '../../../../base/common/lifecycle.js';
import { URI } from '../../../../base/common/uri.js';
import { localize } from '../../../../nls.js';
import { InstantiationType, registerSingleton } from '../../../../platform/instantiation/common/extensions.js';
import { createDecorator } from '../../../../platform/instantiation/common/instantiation.js';
import { IWorkspaceContextService } from '../../../../platform/workspace/common/workspace.js';

export const IWorkspaceWriteProtection = createDecorator<IWorkspaceWriteProtection>('workspaceWriteProtection');

export interface IWorkspaceWriteProtection {
	readonly _serviceBrand: undefined;
	readonly enabled: boolean;
	readonly onDidChange: Event<boolean>;
	toggle(): void;
	protects(resource: URI): boolean;
	assertWritable(resource: URI): void;
}

/** Session-local so toggling protection never needs to write workspace settings. */
export class WorkspaceWriteProtection extends Disposable implements IWorkspaceWriteProtection {
	declare readonly _serviceBrand: undefined;

	private active = false;
	private readonly changeEmitter = this._register(new Emitter<boolean>());
	readonly onDidChange = this.changeEmitter.event;

	constructor(@IWorkspaceContextService private readonly context: IWorkspaceContextService) {
		super();
	}

	get enabled(): boolean {
		return this.active;
	}

	toggle(): void {
		this.active = !this.active;
		this.changeEmitter.fire(this.active);
	}

	protects(resource: URI): boolean {
		return this.active && this.context.isInsideWorkspace(resource);
	}

	assertWritable(resource: URI): void {
		if (this.protects(resource)) {
			throw new Error(localize('workspaceWriteBlocked', "Turn off read-only workspace mode to change {0}.", resource.path));
		}
	}
}

registerSingleton(IWorkspaceWriteProtection, WorkspaceWriteProtection, InstantiationType.Delayed);
