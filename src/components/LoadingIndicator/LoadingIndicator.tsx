import React, { FC, Suspense } from "react";
import { StatusWrapper } from "./LoadingIndicator.styled";
import { BounceLoader } from "react-spinners";

interface LoadingIndicatorProps {
  statusMessage: string;
}

const LoadingIndicator: FC<LoadingIndicatorProps> = (
  props: LoadingIndicatorProps
) => {
  return (
    <StatusWrapper>
      <BounceLoader color="#32cd32" />
      <p>{props.statusMessage}</p>
    </StatusWrapper>
  );
};

export default LoadingIndicator;
