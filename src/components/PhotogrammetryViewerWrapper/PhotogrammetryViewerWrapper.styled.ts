import styled from 'styled-components';

export const PhotogrammetryViewerWrapperWrapper = styled.div`
  text-align: center;
  position: relative;
  margin: auto;
  padding: 0;
  width: 100%;
  height: 100%;
  display: flex;
  justify-content: center;
  align-items: center;

  background-color: #f1f1f1;
  color: #333;

  @media (prefers-color-scheme: dark) {
    background-color: #333;
    color: #fff;
  }
`;
