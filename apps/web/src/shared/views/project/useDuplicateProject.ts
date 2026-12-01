import { useCallback, useState } from "react";

import { useAppDispatch } from "@/app/hooks/store.hooks";
import { routes } from "@/app/router";
import { projectDuplicationRequested } from "@/shared/core/project-duplication/projectDuplicationRequested.action";

const useDuplicateProject = (projectId: string, from: "evaluations" | "impacts" | "site") => {
  const dispatch = useAppDispatch();
  const [duplicationState, setDuplicationState] = useState<"idle" | "error" | "loading">("idle");

  const onDuplicateProject = useCallback(async () => {
    setDuplicationState("loading");
    try {
      const newProjectId = await dispatch(
        projectDuplicationRequested({ reconversionProjectId: projectId }),
      ).unwrap();
      routes.updateProject({ projectId: newProjectId, from }).push();
    } catch (err) {
      console.error("Impossible de dupliquer le projet", err);
      setDuplicationState("error");
    }
  }, [dispatch, projectId, from]);

  return { onDuplicateProject, duplicationState };
};

export default useDuplicateProject;
